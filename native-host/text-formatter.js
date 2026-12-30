'use strict';

/**
 * Port of SniperHAT's TextFormatter.swift
 * Reconstructs OCR text blocks (in normalized bottom-left Vision-style coordinates:
 * x in [0,1] left->right, y in [0,1] bottom->top) into clean reading order.
 */

function rectMinX(b) { return b.x; }
function rectMaxX(b) { return b.x + b.width; }
function rectMinY(b) { return b.y; }
function rectMaxY(b) { return b.y + b.height; }
function rectMidY(b) { return b.y + b.height * 0.5; }

function isSameVisualLine(a, b) {
  const minHeight = Math.min(a.height, b.height);
  if (minHeight <= 0) return false;

  const verticalOverlap = Math.min(rectMaxY(a), rectMaxY(b)) - Math.max(rectMinY(a), rectMinY(b));
  const hasStrongVerticalOverlap = verticalOverlap >= minHeight * 0.45;

  const minWidth = Math.min(a.width, b.width);
  const horizontalOverlap = Math.min(rectMaxX(a), rectMaxX(b)) - Math.max(rectMinX(a), rectMinX(b));
  const isHorizontallySeparate = minWidth <= 0 || horizontalOverlap < minWidth * 0.25;

  return hasStrongVerticalOverlap && isHorizontallySeparate;
}

function groupIntoRows(blocks) {
  const sorted = [...blocks].sort((lhs, rhs) => {
    const midDiff = rectMidY(rhs.boundingBox) - rectMidY(lhs.boundingBox);
    if (midDiff !== 0) return midDiff;
    return lhs.boundingBox.x - rhs.boundingBox.x;
  });

  const rows = [];
  for (const block of sorted) {
    let matchIndex = -1;
    for (let i = rows.length - 1; i >= 0; i--) {
      if (rows[i].some(anchor => isSameVisualLine(anchor.boundingBox, block.boundingBox))) {
        matchIndex = i;
        break;
      }
    }
    if (matchIndex !== -1) {
      rows[matchIndex].push(block);
    } else {
      rows.push([block]);
    }
  }

  return rows
    .map(row => row.sort((a, b) => a.boundingBox.x - b.boundingBox.x))
    .sort((lhs, rhs) => {
      const lhsY = lhs.reduce((s, b) => s + rectMidY(b.boundingBox), 0) / Math.max(lhs.length, 1);
      const rhsY = rhs.reduce((s, b) => s + rectMidY(b.boundingBox), 0) / Math.max(rhs.length, 1);
      return rhsY - lhsY;
    });
}

function startsWithListMarker(line) {
  const trimmed = line.trim();
  const bulletPrefixes = ['• ', '- ', '* ', '◦ ', '▪ ', '– ', '— '];
  if (bulletPrefixes.some(p => trimmed.startsWith(p))) return true;
  if (/^(\(?\d{1,3}[\.\)]|[A-Za-z][\.\)])\s+/.test(trimmed)) return true;
  return false;
}

function formatProse(blocks, ignoreLineBreaks = false) {
  const rows = groupIntoRows(blocks);
  if (rows.length === 0) return '';

  if (!ignoreLineBreaks) {
    return rows
      .map(row => row.map(b => b.text).join(' '))
      .join('\n')
      .trim();
  }

  let output = '';
  for (let index = 0; index < rows.length; index++) {
    const row = rows[index];
    const lineText = row.map(b => b.text).join(' ').trim();
    if (!lineText) continue;

    if (index === 0 || !output) {
      output = lineText;
      continue;
    }

    const prevRow = rows[index - 1];
    const prevMinY = Math.min(...prevRow.map(b => rectMinY(b.boundingBox)));
    const currMaxY = Math.max(...row.map(b => rectMaxY(b.boundingBox)));
    const avgHeight = row.reduce((s, b) => s + b.boundingBox.height, 0) / Math.max(row.length, 1);
    const verticalGap = prevMinY - currMaxY;

    if (verticalGap > Math.max(avgHeight * 0.85, 0.025)) {
      output += '\n\n' + lineText;
    } else if (startsWithListMarker(lineText)) {
      output += '\n' + lineText;
    } else {
      output += ' ' + lineText;
    }
  }
  return output.trim();
}

function averageWordsPerRow(rows) {
  if (rows.length === 0) return 0;
  const totalWords = rows.reduce((acc, row) => {
    const line = row.map(b => b.text).join(' ');
    const words = line.trim().split(/\s+/).filter(Boolean).length;
    return acc + words;
  }, 0);
  return totalWords / rows.length;
}

function formatMultiColumnProseIfDetected(blocks, ignoreLineBreaks = false) {
  if (blocks.length < 4) return null;

  let bestSplit = null;
  let bestGutterWidth = 0;

  for (let splitX = 0.25; splitX <= 0.75 + 1e-9; splitX += 0.02) {
    const crossing = blocks.some(b => rectMinX(b.boundingBox) < splitX && rectMaxX(b.boundingBox) > splitX);
    if (crossing) continue;

    const leftBlocks = blocks.filter(b => rectMaxX(b.boundingBox) <= splitX);
    const rightBlocks = blocks.filter(b => rectMinX(b.boundingBox) >= splitX);
    if (leftBlocks.length < 2 || rightBlocks.length < 2) continue;

    const leftMaxX = Math.max(...leftBlocks.map(b => rectMaxX(b.boundingBox)));
    const rightMinX = Math.min(...rightBlocks.map(b => rectMinX(b.boundingBox)));
    const gutter = rightMinX - leftMaxX;
    if (gutter >= 0.045 && gutter > bestGutterWidth) {
      bestGutterWidth = gutter;
      bestSplit = splitX;
    }
  }

  if (bestSplit === null) return null;

  const leftBlocks = blocks.filter(b => rectMaxX(b.boundingBox) <= bestSplit);
  const rightBlocks = blocks.filter(b => rectMinX(b.boundingBox) >= bestSplit);

  const leftRows = groupIntoRows(leftBlocks);
  const rightRows = groupIntoRows(rightBlocks);

  const leftAvgWords = averageWordsPerRow(leftRows);
  const rightAvgWords = averageWordsPerRow(rightRows);
  if (leftAvgWords < 2.3 || rightAvgWords < 2.3) return null;

  const leftText = formatProse(leftBlocks, ignoreLineBreaks);
  const rightText = formatProse(rightBlocks, ignoreLineBreaks);
  if (!leftText || !rightText) return null;

  return leftText + '\n\n' + rightText;
}

function clusterColumnAnchors(rows) {
  const allMinXs = rows.flatMap(r => r.map(b => rectMinX(b.boundingBox))).sort((a, b) => a - b);
  if (allMinXs.length === 0) return [];

  const clusters = [];
  const clusterThreshold = 0.045;

  for (const x of allMinXs) {
    if (clusters.length > 0) {
      const last = clusters[clusters.length - 1];
      const mean = last.reduce((s, v) => s + v, 0) / last.length;
      if (Math.abs(x - mean) <= clusterThreshold) {
        last.push(x);
        continue;
      }
    }
    clusters.push([x]);
  }

  return clusters.map(c => c.reduce((s, v) => s + v, 0) / c.length);
}

function nearestColumnIndex(minX, anchors) {
  let bestIdx = 0;
  let bestDist = Math.abs(minX - anchors[0]);
  for (let i = 1; i < anchors.length; i++) {
    const dist = Math.abs(minX - anchors[i]);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function formatAsTable(blocks) {
  const rows = groupIntoRows(blocks);
  if (rows.length === 0) return '';

  const anchors = clusterColumnAnchors(rows);
  if (anchors.length < 2) {
    return rows.map(row => row.map(b => b.text).join('\t')).join('\n').trim();
  }

  const outputLines = [];
  for (const row of rows) {
    const cells = Array(anchors.length).fill('');
    for (const block of row) {
      const colIndex = nearestColumnIndex(rectMinX(block.boundingBox), anchors);
      cells[colIndex] = cells[colIndex] ? `${cells[colIndex]} ${block.text}` : block.text;
    }
    while (cells.length > 1 && cells[cells.length - 1] === '') {
      cells.pop();
    }
    outputLines.push(cells.join('\t'));
  }

  return outputLines.join('\n').trim();
}

function looksLikeTable(blocks) {
  const rows = groupIntoRows(blocks);
  if (rows.length < 2) return false;

  const multiCellRows = rows.filter(row => {
    if (row.length < 2) return false;
    for (let i = 0; i < row.length - 1; i++) {
      const gap = rectMinX(row[i + 1].boundingBox) - rectMaxX(row[i].boundingBox);
      if (gap > 0.025) return true;
    }
    return false;
  });

  if (multiCellRows.length < 2) return false;

  const anchors = clusterColumnAnchors(rows);
  if (anchors.length === 2) {
    const avgWords = averageWordsPerRow(rows);
    if (avgWords >= 6.0) return false;
  }
  return true;
}

function looksLikeDiagramOrChart(blocks) {
  if (blocks.length < 4) return false;

  const shortLabelCount = blocks.filter(b => b.text.trim().split(/\s+/).filter(Boolean).length <= 3).length;
  const shortRatio = shortLabelCount / blocks.length;

  const rows = groupIntoRows(blocks);
  const singleBlockRows = rows.filter(r => r.length === 1).length;
  const scatteredX = new Set(blocks.map(b => Math.round(rectMinX(b.boundingBox) * 10))).size;

  return shortRatio >= 0.70 && scatteredX >= 4 && singleBlockRows >= Math.floor(rows.length / 2);
}

function formatDiagramLabels(blocks) {
  const rows = groupIntoRows(blocks);
  return rows.map(row => row.map(b => b.text).join(' ')).join('\n').trim();
}

function formatPlainString(text, ignoreLineBreaks = false) {
  const trimmed = (text || '').trim();
  if (!ignoreLineBreaks || !trimmed) return trimmed;

  return trimmed
    .split('\n\n')
    .map(p => p.split(/\r?\n/).map(l => l.trim()).filter(Boolean).join(' '))
    .filter(Boolean)
    .join('\n\n');
}

function formatWithLayout(result, { ignoreLineBreaks = false, tableMode = 'automatic' } = {}) {
  const blocks = Array.isArray(result.blocks) ? result.blocks : [];
  const uncertainBlockCount = blocks.filter(b => b.confidence < 0.50).length;

  if (blocks.length === 0) {
    return {
      text: formatPlainString(result.rawText || '', ignoreLineBreaks),
      layout: 'prose',
      uncertainBlockCount
    };
  }

  if (tableMode === 'off' || tableMode === 'plainText') {
    const colText = formatMultiColumnProseIfDetected(blocks, ignoreLineBreaks);
    if (colText) {
      return { text: colText, layout: 'multiColumn', uncertainBlockCount };
    }
    const layout = looksLikeDiagramOrChart(blocks) ? 'diagramOrChart' : 'prose';
    return { text: formatProse(blocks, ignoreLineBreaks), layout, uncertainBlockCount };
  }

  if (tableMode === 'tabSeparated') {
    return { text: formatAsTable(blocks), layout: 'table', uncertainBlockCount };
  }

  // automatic
  if (looksLikeTable(blocks)) {
    return { text: formatAsTable(blocks), layout: 'table', uncertainBlockCount };
  }
  const colText = formatMultiColumnProseIfDetected(blocks, ignoreLineBreaks);
  if (colText) {
    return { text: colText, layout: 'multiColumn', uncertainBlockCount };
  }
  if (looksLikeDiagramOrChart(blocks)) {
    return { text: formatDiagramLabels(blocks), layout: 'diagramOrChart', uncertainBlockCount };
  }
  return { text: formatProse(blocks, ignoreLineBreaks), layout: 'prose', uncertainBlockCount };
}

module.exports = {
  formatWithLayout,
  groupIntoRows,
  formatProse,
  formatAsTable,
  formatMultiColumnProseIfDetected
};
