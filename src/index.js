#!/usr/bin/env node

import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import yargs from 'yargs/yargs';
import { hideBin } from 'yargs/helpers';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const argv = yargs(hideBin(process.argv))
  .option('input', {
    alias: 'i',
    description: '入力画像のパス',
    type: 'string',
    demandOption: true
  })
  .option('output', {
    alias: 'o',
    description: '出力画像のパス',
    type: 'string'
  })
  .option('size', {
    alias: 's',
    description: '出力画像のサイズ（ピクセル）',
    type: 'number',
    default: 512
  })
  .option('quality', {
    alias: 'q',
    description: 'PNG圧縮品質 (1-9)',
    type: 'number',
    default: 9
  })
  .help()
  .alias('help', 'h')
  .example('node src/index.js -i input.jpg -o output.png', '基本的な使用方法')
  .example('node src/index.js -i avatar.png -s 256', 'サイズを256x256に指定')
  .parse();

/**
 * 画像を円形にトリミング
 * @param {string} inputPath - 入力画像のパス
 * @param {string} outputPath - 出力画像のパス
 * @param {number} size - 出力画像のサイズ（ピクセル）
 * @param {number} quality - PNG圧縮品質
 */
async function circleCrop(inputPath, outputPath, size, quality) {
  try {
    // ファイルの存在確認
    if (!fs.existsSync(inputPath)) {
      throw new Error(`入力ファイルが見つかりません: ${inputPath}`);
    }

    // SVGで円形マスクを作成（白い円で、その外側を透明にする）
    const circleMask = Buffer.from(
      `<svg width="${size}" height="${size}">
        <circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="white"/>
      </svg>`
    );

    // 画像を処理
    // 1. 入力画像を読み込み
    // 2. 正方形にリサイズ（fit: 'cover'で中心を基準にクロップ）
    // 3. SVGマスクを適用（blend: 'dest-in'で円形に切り抜き）
    // 4. PNG形式で出力（透過背景）
    const image = sharp(inputPath)
      .resize(size, size, {
        fit: 'cover',
        position: 'center'
      })
      .composite([
        {
          input: circleMask,
          blend: 'dest-in'
        }
      ])
      .png({ compressionLevel: quality });

    await image.toFile(outputPath);

    // 出力ファイルのサイズを取得
    const stats = fs.statSync(outputPath);
    const fileSizeKB = (stats.size / 1024).toFixed(2);

    console.log(`✓ 処理完了!`);
    console.log(`  入力: ${inputPath}`);
    console.log(`  出力: ${outputPath}`);
    console.log(`  サイズ: ${size}x${size}px`);
    console.log(`  ファイルサイズ: ${fileSizeKB}KB`);
  } catch (error) {
    console.error('✗ エラーが発生しました:', error.message);
    process.exit(1);
  }
}

// デフォルトの出力パスを決定
let outputPath = argv.output;
if (!outputPath) {
  const inputDir = path.dirname(argv.input);
  const inputName = path.basename(argv.input, path.extname(argv.input));
  outputPath = path.join(inputDir, `${inputName}_circle.png`);
}

// 処理実行
circleCrop(argv.input, outputPath, argv.size, argv.quality);
