const fs = require('fs').promises;
const path = require('path');
const sharp = require('sharp');
const TGA = require('tga');
const { createCanvas, Image, ImageData } = require('canvas');

// Configuration
const CONFIG = {
  sourceDir: '/home/sjsanc/dl/tgi',
  outputDir: '/home/sjsanc/work/passive-knights/pixelated',
  pattern: '_h.tga',
  pixelScale: 4, // Pixel block size (0-50, will be multiplied by 0.01 in pixelit)
  useColorPalette: false, // Set to true for retro color palette
  palette: [
    [140, 143, 174], [88, 69, 99], [62, 33, 55], [154, 99, 72],
    [215, 155, 125], [245, 237, 186], [192, 199, 65], [100, 125, 52],
    [228, 148, 58], [157, 48, 59], [210, 100, 113], [112, 55, 127],
    [126, 196, 193], [52, 133, 157], [23, 67, 75], [31, 14, 28]
  ],
  concurrency: 10 // Number of images to process in parallel
};

// Load and adapt pixelit for Node.js
class PixelitNodeAdapter {
  constructor(imageBuffer, config = {}) {
    this.scale = config.scale && config.scale > 0 && config.scale <= 50
      ? config.scale * 0.01
      : 8 * 0.01;
    this.palette = config.palette || CONFIG.palette;
    this.useColorPalette = config.useColorPalette || false;
    this.imageBuffer = imageBuffer;
  }

  async process() {
    // Load image into canvas
    const img = new Image();

    return new Promise((resolve, reject) => {
      img.onload = () => {
        try {
          const canvas = createCanvas(img.width, img.height);
          const ctx = canvas.getContext('2d');

          // Draw original image
          ctx.drawImage(img, 0, 0);

          // Get image data
          const imageData = ctx.getImageData(0, 0, img.width, img.height);

          // Apply pixelation
          const pixelatedData = this.pixelate(imageData, img.width, img.height);

          // Put pixelated data back
          ctx.putImageData(pixelatedData, 0, 0);

          resolve(canvas.toBuffer('image/png'));
        } catch (error) {
          reject(error);
        }
      };

      img.onerror = reject;

      // Set source after setting up handlers
      img.src = this.imageBuffer;
    });
  }

  pixelate(imageData, width, height) {
    const data = imageData.data;
    const pixelSize = Math.max(1, Math.floor(width * this.scale));

    // Create new image data
    const newImageData = new ImageData(width, height);
    const newData = newImageData.data;

    // Process in blocks
    for (let y = 0; y < height; y += pixelSize) {
      for (let x = 0; x < width; x += pixelSize) {
        // Get average color for this block
        let r = 0, g = 0, b = 0, a = 0, count = 0;

        for (let dy = 0; dy < pixelSize && y + dy < height; dy++) {
          for (let dx = 0; dx < pixelSize && x + dx < width; dx++) {
            const idx = ((y + dy) * width + (x + dx)) * 4;
            r += data[idx];
            g += data[idx + 1];
            b += data[idx + 2];
            a += data[idx + 3];
            count++;
          }
        }

        r = Math.floor(r / count);
        g = Math.floor(g / count);
        b = Math.floor(b / count);
        a = Math.floor(a / count);

        // Apply color palette if enabled
        if (this.useColorPalette) {
          const nearest = this.nearestColor([r, g, b]);
          r = nearest[0];
          g = nearest[1];
          b = nearest[2];
        }

        // Fill the block with the averaged color
        for (let dy = 0; dy < pixelSize && y + dy < height; dy++) {
          for (let dx = 0; dx < pixelSize && x + dx < width; dx++) {
            const idx = ((y + dy) * width + (x + dx)) * 4;
            newData[idx] = r;
            newData[idx + 1] = g;
            newData[idx + 2] = b;
            newData[idx + 3] = a;
          }
        }
      }
    }

    return newImageData;
  }

  nearestColor(color) {
    let minDistance = Infinity;
    let nearest = this.palette[0];

    for (const paletteColor of this.palette) {
      const distance = Math.sqrt(
        Math.pow(color[0] - paletteColor[0], 2) +
        Math.pow(color[1] - paletteColor[1], 2) +
        Math.pow(color[2] - paletteColor[2], 2)
      );

      if (distance < minDistance) {
        minDistance = distance;
        nearest = paletteColor;
      }
    }

    return nearest;
  }
}

// Find all _h.tga files recursively
async function findTgaFiles(dir) {
  const files = [];

  async function scan(currentDir) {
    const entries = await fs.readdir(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);

      if (entry.isDirectory()) {
        await scan(fullPath);
      } else if (entry.name.includes(CONFIG.pattern)) {
        files.push(fullPath);
      }
    }
  }

  await scan(dir);
  return files;
}

// Convert TGA to PNG buffer using TGA decoder + sharp
async function convertTgaToPng(tgaPath) {
  console.log(`Converting: ${path.basename(tgaPath)}`);

  // Read TGA file
  const tgaBuffer = await fs.readFile(tgaPath);
  const tga = new TGA(Buffer.from(tgaBuffer));

  // Convert to raw pixel data
  const { width, height } = tga;
  const pixels = tga.pixels;

  // Create PNG from raw pixel data using sharp
  return await sharp(pixels, {
    raw: {
      width,
      height,
      channels: 4 // RGBA
    }
  }).png().toBuffer();
}

// Pixelate image using pixelit-style processing
async function pixelateImage(pngBuffer, outputPath) {
  try {
    const pixelit = new PixelitNodeAdapter(pngBuffer, {
      scale: CONFIG.pixelScale,
      palette: CONFIG.palette,
      useColorPalette: CONFIG.useColorPalette
    });

    const pixelatedBuffer = await pixelit.process();

    // Get original dimensions
    const metadata = await sharp(pixelatedBuffer).metadata();
    const { width, height } = metadata;

    // Make square by using the larger dimension
    const maxDimension = Math.max(width, height);

    const squareBuffer = await sharp(pixelatedBuffer)
      .resize(maxDimension, maxDimension, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 }
      })
      .png()
      .toBuffer();

    await fs.writeFile(outputPath, squareBuffer);

    console.log(`Saved: ${outputPath}`);
  } catch (error) {
    console.error(`Failed to pixelate:`, error.message);
    throw error;
  }
}

// Process a single file
async function processSingleFile(tgaPath) {
  const relativePath = path.relative(CONFIG.sourceDir, tgaPath);
  const dirname = path.dirname(relativePath);
  const filename = path.basename(tgaPath, '.tga') + '.png';

  // Create output directory
  const outputDir = path.join(CONFIG.outputDir, dirname);
  await fs.mkdir(outputDir, { recursive: true });

  const outputPath = path.join(outputDir, filename);

  // Convert TGA to PNG
  const pngBuffer = await convertTgaToPng(tgaPath);

  // Pixelate and save
  await pixelateImage(pngBuffer, outputPath);
}

// Process files in batches for parallel execution
async function processBatch(files, batchNumber, totalBatches) {
  const results = await Promise.allSettled(
    files.map(file => processSingleFile(file))
  );

  const succeeded = results.filter(r => r.status === 'fulfilled').length;
  const failed = results.filter(r => r.status === 'rejected').length;

  console.log(`Batch ${batchNumber}/${totalBatches} complete: ${succeeded} succeeded, ${failed} failed`);

  return { succeeded, failed };
}

// Main processing function
async function processAll() {
  console.log('Starting pixelation process...\n');
  console.log(`Source: ${CONFIG.sourceDir}`);
  console.log(`Output: ${CONFIG.outputDir}`);
  console.log(`Pixel scale: ${CONFIG.pixelScale}`);
  console.log(`Using color palette: ${CONFIG.useColorPalette}`);
  console.log(`Concurrency: ${CONFIG.concurrency}\n`);

  // Find all TGA files
  console.log('Scanning for _h.tga files...');
  const tgaFiles = await findTgaFiles(CONFIG.sourceDir);
  console.log(`Found ${tgaFiles.length} files\n`);

  // Split files into batches
  const batches = [];
  for (let i = 0; i < tgaFiles.length; i += CONFIG.concurrency) {
    batches.push(tgaFiles.slice(i, i + CONFIG.concurrency));
  }

  console.log(`Processing in ${batches.length} batches...\n`);

  let totalProcessed = 0;
  let totalFailed = 0;
  const startTime = Date.now();

  // Process batches sequentially, but files within each batch in parallel
  for (let i = 0; i < batches.length; i++) {
    const { succeeded, failed } = await processBatch(batches[i], i + 1, batches.length);
    totalProcessed += succeeded;
    totalFailed += failed;

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    const rate = (totalProcessed / (Date.now() - startTime) * 1000).toFixed(2);
    console.log(`Progress: ${totalProcessed + totalFailed}/${tgaFiles.length} (${rate} files/sec, ${elapsed}s elapsed)\n`);
  }

  const totalTime = ((Date.now() - startTime) / 1000).toFixed(1);
  const avgRate = (totalProcessed / (Date.now() - startTime) * 1000).toFixed(2);

  console.log('\n=== Processing Complete ===');
  console.log(`Successfully processed: ${totalProcessed}`);
  console.log(`Failed: ${totalFailed}`);
  console.log(`Total: ${tgaFiles.length}`);
  console.log(`Time: ${totalTime}s (${avgRate} files/sec average)`);
}

// Run the script
processAll().catch(console.error);
