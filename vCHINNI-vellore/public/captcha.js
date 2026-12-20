import { biases, weights } from "./captcha-model.js";

const LABELS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const WIDTH = 200;
const HEIGHT = 40;

// This is the image preprocessing used by UniCC's MIT-licensed classifier.
function classify(block) {
  const average = block.reduce((sum, pixel) => sum + pixel, 0) / block.length;
  const scores = [...biases];
  for (const [index, pixel] of block.entries()) {
    if (pixel <= average) continue;
    for (let label = 0; label < LABELS.length; label++) {
      scores[label] += weights[index][label];
    }
  }

  const maximum = Math.max(...scores);
  const winner = scores.indexOf(maximum);
  const confidence =
    1 / scores.reduce((sum, score) => sum + Math.exp(score - maximum), 0);
  return { character: LABELS[winner], confidence };
}

export function recognizePixels(pixels, width, height) {
  if (
    width !== WIDTH ||
    height !== HEIGHT ||
    pixels.length !== WIDTH * HEIGHT * 4
  ) {
    return null;
  }

  const saturation = [];
  for (let index = 0; index < pixels.length; index += 4) {
    const red = pixels[index];
    const green = pixels[index + 1];
    const blue = pixels[index + 2];
    const maximum = Math.max(red, green, blue);
    const minimum = Math.min(red, green, blue);
    saturation.push(
      maximum ? Math.round(((maximum - minimum) * 255) / maximum) : 0,
    );
  }

  let answer = "";
  let confidence = 1;

  for (let index = 0; index < 6; index++) {
    const left = (index + 1) * 25 + 2;
    const top = 8 + 5 * (index % 2);
    const block = [];
    for (let y = top; y < top + 22; y++) {
      for (let x = left; x < left + 24; x++) {
        block.push(saturation[y * WIDTH + x]);
      }
    }
    // An empty or unsupported image should keep the manual entry field blank.
    if (Math.max(...block) === Math.min(...block)) return null;
    const result = classify(block);
    answer += result.character;
    confidence = Math.min(confidence, result.confidence);
  }

  return { answer, confidence };
}

export async function recognizeCaptcha(image) {
  await image.decode();
  if (image.naturalWidth !== WIDTH || image.naturalHeight !== HEIGHT)
    return null;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(image, 0, 0);
  return recognizePixels(
    context.getImageData(0, 0, WIDTH, HEIGHT).data,
    WIDTH,
    HEIGHT,
  );
}
