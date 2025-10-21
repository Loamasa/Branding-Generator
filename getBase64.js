import { readFileSync } from 'fs';
import { join } from 'path';

const imagePath = join(process.cwd(), 'public', 'Veridaq_Logo_Cropped.png');
try {
  const imageBuffer = readFileSync(imagePath);
  const base64Image = imageBuffer.toString('base64');
  console.log(`data:image/png;base64,${base64Image}`);
} catch (error) {
  console.error('Error reading image file:', error.message);
}