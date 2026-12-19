import manifest from "../data/diffusion/manifest.json" with { type: "json" };
import read from "../data/diffusion/read.json" with { type: "json" };
import { diffusion as d, lead } from "../data/diffusion.js";
import { layers, noise, signal } from "../data/diffusion/math.js";
import { further, trail, chapter, choice, esc, minus, out, says, table } from "../relevia/parts.js";
import { averageSays, curves, measure, measureSays, ratio, reverseChart, reverseSays, schedule } from "./charts.js";

/*
 * The diffusion case study as plain HTML, written while the page is built. The browser only adds
 * to it. A recorded number goes through `c`, which takes it from the evidence manifest and marks it
 * with the name of its claim; a test compares the finished page with the source.
 */
const claims = new Map(manifest.claims.map((x) => [x.id, x]));
const FORMATS = { "": (v) => String(v), n: (v) => v.toLocaleString("en-GB"), three: (v) => v.toFixed(3), six: (v) => v.toFixed(6) };
const c = (id, as = "") => { const x = claims.get(id); if (!x) throw new Error(`no claim ${id}`); return `<data value="${x.value}" data-claim="${id}">${FORMATS[as](x.value)}</data>`; };
const six = (id) => c(id, "six"); const file = (path, text) => out(d.file(path), text); const line = (name, text) => out(d.line(name), text);
const at = (t) => d.steps.find((s) => s.t === t); const pc = (v, n = 2) => `${(Math.abs(v) * 100).toFixed(n)}%`;

/** Three kinds of evidence, named beside every exhibit. */
const KINDS = { recorded: ["Recorded", "Made by the trained networks in the original run."], worked: ["Worked out", "Calculated here from the recorded numbers or the published schedule."], drawn: ["Drawing", "Explains an idea. Not an output of the networks."] };
const kind = (id, more = "") => `<p class="kind" data-kind="${id}"><b>${KINDS[id][0]}</b> ${more || KINDS[id][1]}</p>`;
const figure = (name, alt, caption, path = `figures/${name}.png`) => { const [w, h] = read.sizes[name]; return `<figure class="plate"><a href="${d.file(path)}" rel="noreferrer" aria-label="Open the original figure on GitHub"><img src="./figures/${name}.webp" width="${w}" height="${h}" loading="lazy" alt="${esc(alt)}"></a><figcaption>${caption}</figcaption></figure>`; };
const hint = (text) => `<p class="try">${text}</p>`;
const stage = (id, label, inside = "") => `<div class="stage" data-stage="${id}"><canvas tabindex="0" role="img" aria-label="${esc(label)}"></canvas>${inside}</div>`;
const key = `<p class="models"><span data-model="noisy">Noisy image</span><span data-model="cnn">CNN</span><span data-model="transformer">CNN + Transformer</span></p>`;
const LEVELS = [["25", "Light noise"], ["100", "Moderate noise"], ["175", "Heavy noise"]];

export const CHAPTERS = [["noise", "Noise"], ["results", "Results"], ["average", "The average"], ["network", "Network"], ["attention", "Attention"], ["training", "Training"], ["reverse", "Reverse"], ["limits", "Limits"], ["evidence", "Evidence"]];

const summary = () => `<section id="summary" class="brief" aria-labelledby="summary-title"><h2 id="summary-title" tabindex="-1">In 30 seconds</h2><dl>
  <div><dt>The question</dt><dd>When a Transformer is added to a network that cleans noisy handwriting, does the handwriting itself come out better?</dd></div>
  <div><dt>What I built</dt><dd>Two PyTorch denoisers trained in the same way on ${c("train", "n")} MNIST images, one with a Transformer and one without. I tested both on ${c("test", "n")} other images.</dd></div>
  <div><dt>What I found</dt><dd>The Transformer lowered the overall error at all three noise levels. Under heavy noise its error on the pen strokes was ${pc(lead(at(175), "strokes"))} higher.</dd></div>
  <div><dt>What is not known</dt><dd>Whether attention is the cause. That network is also 19% larger, and I trained each one only once.</dd></div>
</dl><p class="sources">${out(d.repository, "Repository")}${file("denoising.ipynb", "Notebook with its outputs")}${file("results/denoising.csv", "Recorded scores")}${file("docs/TECHNICAL.md", "Technical notes")}</p></section>`;

const pins = () => chapter("noise", "A digit made of 784 pins", `
  <div class="two"><div class="prose"><p>Every image here is a grid of 28 by 28 pixels. On this board each pixel is a pin: the brighter the pixel, the further it stands out.</p><p>A diffusion model learns from images that have been spoiled on purpose. Noise is mixed in over ${c("steps")} steps, and the network is asked which noise was added. Knowing the noise, it can work back to the digit.</p></div>
  <p class="aside">Step 0 already holds a trace of noise, so the clean image is a separate state before it. Even the last step is not pure noise: ${c("signal-left", "three")} of the squared signal is left.</p></div>
  <div class="exhibit" data-board>
    <div class="controls">${choice("mode", "What the board shows", [["noise", "Add noise"], ["outputs", "See what the networks made"], ["errors", "Compare the mistakes"]])}</div>
    <div class="bench">
      ${stage("board", "A board of 784 metal pins showing a handwritten digit. Drag or use the arrow keys to turn it. Click a pin to read its value.", `<canvas class="flat" width="560" height="560" role="img" aria-label="The same digit as a flat picture" hidden></canvas>`)}
      <div class="panel">
        ${hint("Drag the board to turn it. Click any pin to read it.")}
        <div data-for="noise"><label for="step" data-step-name>Step 100</label><input id="step" type="range" min="-1" max="199" value="100"><div class="ticks" aria-label="Jump to a step" role="group">${[["-1", "Clean"], ...[0, 25, 50, 100, 150, 175, 199].map((t) => [String(t), String(t)])].map(([v, n]) => `<button type="button" data-t="${v}">${n}</button>`).join("")}</div></div>
        <div data-for="outputs" hidden>${choice("output", "Picture", [["clean", "Original"], ["noisy", "Noisy input"], ["cnn", "CNN"], ["transformer", "CNN + Transformer"]], 2)}</div>
        <div data-for="errors" hidden>${choice("error", "Mistakes", [["cnn", "CNN"], ["transformer", "CNN + Transformer"], ["closer", "Which is closer"]], 2)}</div>
        <p class="says" role="status" data-board-says></p>
        <p class="pin" data-pin></p>
        <div class="picks"><span>Digit</span>${choice("digit", "Digit", read.digits.map((x, i) => [String(i), String(x.label)]))}</div>
        <div class="acts"><button type="button" data-act="fresh" data-for="noise">New noise</button><button type="button" data-act="play" data-for="noise" aria-pressed="false">Sweep all 200 steps</button><button type="button" data-act="flat" aria-pressed="false">Flat view</button><button type="button" data-act="reset">Reset</button></div>
        <div data-for="noise">${kind("worked", "The noise follows the same schedule as the code. The digits are read from my printed figure.")}</div><div data-for="outputs" hidden>${kind("recorded", "Read from the pixels of my printed figure at step 100: 256 grey levels, not the original arrays.")}</div><div data-for="errors" hidden>${kind("worked", "Differences between the printed pictures at step 100. Close to the originals, but not exact.")}</div>
      </div>
    </div>
  </div>
  <div class="two even"><div><h3>How much digit is left</h3><div data-schedule>${schedule(100)}</div></div>
  <div class="prose maths"><p class="formula">x<sub>t</sub> = √ᾱ<sub>t</sub> · x<sub>0</sub> + √(1 − ᾱ<sub>t</sub>) · ε</p><p>The original pixel x<sub>0</sub> is scaled down and random noise ε is added. <span data-now>At step 100 the pixel is multiplied by ${signal(100).toFixed(3)} and the noise by ${noise(100).toFixed(3)}.</span></p><p class="aside">β rises in a straight line from 0.0001 to 0.02, and ᾱ is the running product of 1 − β.</p><p class="sources">${line("schedule", "The schedule in the code")}${line("forward", "The noise function")}</p></div></div>`, "wide");

const results = () => chapter("results", "Better on average", `
  <div class="lead"><p>Both networks saw the same ${c("test", "n")} test images with the same noise. The one with a Transformer had the lower error and the higher similarity at every noise level I tested.</p></div>
  <div class="exhibit" data-measure><div class="controls">${choice("measure", "Measure", [["mse", "Error"], ["ssim", "Similarity"], ["difference", "Difference"], ["relative", "Percentage change"]])}</div>
    ${key}<div data-chart>${measure("mse")}</div>${says(measureSays.mse, "data-measure-says")}${kind("recorded", "Averages over the whole test set. One training run for each network.")}</div>
  ${table("Every score", ["Step", "Model", "Error (MSE)", "Similarity (SSIM)", "Error on strokes", "Error on background"], d.steps.flatMap((s) => [["noisy", "Noisy image"], ["cnn", "CNN"], ["transformer", "CNN + Transformer"]].map(([m, n]) => [String(s.t), n, six(`t${s.t}-${m}-mse`), six(`t${s.t}-${m}-ssim`), m === "noisy" ? "Not recorded" : six(`t${s.t}-${m}-foreground`), m === "noisy" ? "Not recorded" : six(`t${s.t}-${m}-background`)])))}
  <h3 class="sub">The reconstructions</h3>
  <div class="pair-figures">${figure("denoising", "Five test digits, 7, 2, 1, 0 and 4, in four columns: the clean image, the noisy image at step 100, the CNN reconstruction and the CNN plus Transformer reconstruction. Both networks recover readable digits.", "Five test digits at step 100, as the notebook printed them. Look at the last row: in the Transformer’s column the 4 has closed at the top and could be read as a 9. This is one example, not a measurement.")}
  <div>${figure("absolute-error", "Error maps for three digits, for each network. Bright areas follow the edges of the strokes.", "Where each network was wrong, for the first three digits. The brightest errors follow the edges of the strokes. The colour scale stops at 0.5.")}${kind("recorded")}</div></div>
  <p class="sources">${line("estimate", "How an image is recovered from the predicted noise")}${file("results/denoising.csv", "results/denoising.csv")}</p>`, "wide");

const average = () => chapter("average", "What does the average hide?", `
  <div class="two"><p class="verdict">A cleaner background can improve the overall score even when the handwriting becomes less accurate.</p>
  <div class="prose"><p>About four in five pixels of a digit image are empty. So I scored the strokes and the background apart. A stroke is any pixel above zero in the clean image, and the rest is background.</p></div></div>
  <div class="exhibit" data-regions><div class="controls">${choice("region", "Part of the image", [["all", "Entire image"], ["strokes", "Handwritten strokes"], ["background", "Background"], ["compare", "Side by side"]])}</div>
    ${key}<div data-chart>${measure("all")}</div>${says(averageSays("all"), "data-region-says")}${kind("recorded", "Error over all stroke pixels, or all background pixels, of the 10,000 test images.")}</div>
  <div class="scales" data-weight>
    <h3 class="sub">How much should the handwriting count?</h3>
    ${hint("Move the slider and watch which network is ahead.")}
    <div class="controls">${choice("weight-step", "Noise level", LEVELS, 2)}</div>
    <p class="winner" role="status" data-winner data-model="transformer">The CNN + Transformer is ahead by 1.6%.</p>
    <div data-curves>${curves(175, at(175).strokePixels)}</div>
    <label for="weight">The strokes count for <output for="weight" data-weight-now>19.3%</output> of the score</label><input id="weight" type="range" min="0" max="100" step="0.1" value="19.3">
    <div class="ends-of"><span>Only the background</span><span>Only the strokes</span></div>
    <div class="acts"><button type="button" data-set="natural">The ordinary average</button><button type="button" data-set="50">Count both equally</button><button type="button" data-set="100">Only the strokes</button></div>
    <p class="note" data-cross></p>
    ${kind("worked", "From the four recorded errors at each step. The slider changes how mistakes are counted. It does not train a new network.")}
  </div>
  <div class="two"><div class="prose maths"><p class="formula">E(w) = w · E<sub>strokes</sub> + (1 − w) · E<sub>background</sub></p><p>Each network’s score is a straight line in w, so two lines can cross at most once. Under heavy noise they cross at ${pc(at(175).crossover, 1)}, under light noise at ${pc(at(25).crossover, 1)}. Under moderate noise they never cross, because the Transformer is better on both parts.</p></div>
  <p class="aside">This is not a measure of readability. A faint edge counts as a stroke, and a digit can be easy to read with many small errors, or hard to read with few.</p></div>
  ${table("The weighting, step by step", ["Step", "Strokes, change", "Background, change", "Equal weights, CNN", "Equal weights, CNN + Transformer", "The two cross at"], d.steps.map((s) => [String(s.t), ratio(s, "strokes"), ratio(s, "background"), ((s.strokes.cnn + s.background.cnn) / 2).toFixed(6), ((s.strokes.attention + s.background.attention) / 2).toFixed(6), s.crossover ? pc(s.crossover, 1) : "Nowhere"]))}
  <div class="pair-figures even">${figure("weight-sensitivity", "Three charts of the difference in weighted error as the stroke weight grows, at steps 25, 100 and 175.", "The same analysis in the original notebook. Below zero, the Transformer is ahead.")}${figure("regional-error", "Bar charts of the error on strokes and on background for both networks at three steps.", "Errors by region, as first plotted.")}</div>
  <p class="sources">${line("regions", "The regional evaluation")}${line("weight", "The weighting analysis")}</p>`, "wide");

const network = () => chapter("network", "One network, with and without", `
  <div class="lead"><p>Both networks shrink the image, work on a small version of it, and build it up again. Copies of the detail cross over so that edges can be put back where they were. The only difference is one block at the narrowest point.</p></div>
  <div class="exhibit" data-network>
    <div class="controls">${choice("model", "Network", [["transformer", "CNN + Transformer"], ["cnn", "CNN"]])}</div>
    ${hint("Click a part, in the model or in the list, to see what it does.")}
    ${stage("network", "The network as glass plates. It goes down from 28 by 28 to 7 by 7 and up again, with two straight copies across.", `<div class="names" aria-hidden="true"></div>`)}
    <div class="parts">${choice("layer", "Part of the network", layers.map((l) => [l.id, l.name]), 6)}</div>
    <div class="about" aria-live="polite">${layers.map((l) => `<article data-about="${l.id}"${l.id === "refiner" ? "" : " hidden"}><div><h3>${l.name}</h3><p>${esc(l.does)}</p><p class="aside">${esc(l.why)}</p></div><div><dl class="facts"><div><dt>In</dt><dd>${l.in}</dd></div><div><dt>Out</dt><dd>${l.out}</dd></div><div><dt>Trainable parameters</dt><dd>${l.params.toLocaleString("en-GB")}</dd></div></dl><pre tabindex="0"><code>${esc(l.code)}</code></pre><p class="sources">${line(l.line, "This part in the notebook")}</p></div></article>`).join("")}</div>
    ${kind("drawn", "One plate stands for eight channels. Sizes and parameter counts come from the code, and they add up to the printed totals.")}
  </div>
  <div class="sizes"><h3 class="sub">What it costs</h3><div class="size"><p><span data-model="cnn">CNN</span> <b>${c("params-cnn", "n")}</b> parameters</p><i style="--w:${((d.models.cnn.params / d.models.attention.params) * 100).toFixed(2)}%"></i></div><div class="size"><p><span data-model="transformer">CNN + Transformer</span> <b>${c("params-transformer", "n")}</b> parameters</p><i style="--w:${((d.models.cnn.params / d.models.attention.params) * 100).toFixed(2)}%" data-more></i></div>
  <p class="note">The Transformer adds ${(d.models.attention.params - d.models.cnn.params).toLocaleString("en-GB")} parameters, ${pc(d.models.attention.params / d.models.cnn.params - 1)} more. So this study compares two networks. It cannot separate attention from extra size.</p></div>
  <div class="two"><div class="prose"><h3>Why attend to 49 places and not 784</h3><p>Attention compares every place with every other. At full size that is 784 × 784 = 614,656 scores for each head. At 7 × 7 it is 49 × 49 = 2,401, which is 256 times fewer scores.</p></div><p class="aside">That is a count of scores, not a measured speed. I did not time the networks.</p></div>`, "wide");

const attention = () => chapter("attention", "Where the Transformer looks", `
  <div class="lead"><p>At the narrowest point the image is 49 places, seven by seven. These are the weights that the centre place gave to all the others, in four separate heads.</p></div>
  <div class="exhibit bench" data-attention>
    ${stage("attention", "Forty-nine points above a handwritten digit. Lines run from the centre point to the others, thicker where the weight is larger. Drag or use the arrow keys to turn it.")}
    <div class="panel">${hint("Choose a head. Click a point to read its weight.")}
      <div class="picks"><span>Image</span>${choice("map", "Image and noise level", read.attention.map((m, i) => [String(i), `${m.digit} at step ${m.step}`]), 1)}</div>
      <div class="picks"><span>Head</span>${choice("head", "Head", [["0", "1"], ["1", "2"], ["2", "3"], ["3", "4"]])}</div>
      <p class="says" role="status" data-attention-says></p>
      ${kind("recorded", "Weights read from the colours of the printed maps, so they are close but not exact. Only the centre place was printed.")}</div>
  </div>
  <div class="maps">${read.attention.map((m, i) => { const name = i === 1 ? "attention" : `attention-t${m.step}-digit${m.digit}`; return `<div data-map="${i}"${i === 1 ? "" : " hidden"}>${figure(name, `The digit ${m.digit}, its noisy version at step ${m.step}, and four 7 by 7 maps of attention weight.`, `The original figure: digit ${m.digit} at step ${m.step}. The red cross is the centre place.`, i === 1 ? "figures/attention.png" : "denoising.ipynb")}</div>`; }).join("")}</div>
  <div class="two even"><div data-entropy><h3>Spread out, or concentrated?</h3><div class="controls">${choice("entropy", "Noise level", LEVELS, 1)}</div>${d.steps.map((s) => `<div class="entropy" data-t="${s.t}"${s.t === 100 ? "" : " hidden"}>${d.entropy.filter((e) => e.t === s.t).map((e) => `<div class="level"><span>Head ${e.head}</span><i style="--m:${(((e.mean - 0.7) / 0.3) * 100).toFixed(2)}%;--s:${((e.sd / 0.3) * 100).toFixed(2)}%"></i><b>${c(`entropy-t${e.t}-h${e.head}`, "three")}</b></div>`).join("")}<div class="level ruler"><span></span><em><span>0.70</span><span>1.00, evenly spread</span></em></div></div>`).join("")}${kind("recorded", "Mean of 256 test images. The bar is one standard deviation between images. The scale starts at 0.70.")}</div>
  <div class="prose maths"><p class="formula">H = −Σ p log p / log 49</p><p>H is 1 when all 49 places get the same weight, and 0 when one place gets everything. All four heads are more concentrated under heavy noise than under light noise. Head 3 stays the most spread out.</p><p class="aside">A concentrated head is not a better one. These maps show where weight went. They do not show that a head caused a stroke to be restored, or that the network understands the digit.</p></div></div>
  <p class="sources">${line("refiner", "The Transformer block")}${line("attention", "How the maps were made")}${file("results/entropy.csv", "results/entropy.csv")}</p>`, "wide");

const training = () => chapter("training", "Trained in the same way", `
  <div class="two"><div>${figure("training", "Validation loss of both networks over 50 epochs. Both curves fall quickly and then flatten very close together.", "The only record of the training curves. The numbers behind them were not saved as a file, so I have not redrawn them.")}${kind("recorded")}</div>
  <div class="prose"><p>Both networks saw ${c("train", "n")} images for ${c("epochs")} epochs, in batches of ${c("batch")}, with AdamW at a learning rate of ${c("learning-rate")} and the gradient norm capped at ${c("clip")}. It ran on a laptop with an RTX 4060.</p><p>After every epoch I measured the error on ${c("validation", "n")} images that were not used for training, and kept the version with the lowest error: epoch ${c("best-cnn")} for the CNN and epoch ${c("best-transformer")} for the CNN + Transformer. Choosing with the test images would have made their result too kind.</p>
  <dl class="facts"><div><dt>Validation loss, CNN</dt><dd>${c("first-loss-cnn")} to ${c("loss-cnn")}</dd></div><div><dt>Validation loss, CNN + Transformer</dt><dd>${c("first-loss-transformer")} to ${c("loss-transformer")}</dd></div></dl><p class="note">This loss is the error in the predicted noise. It is not the same as the error of the cleaned image.</p></div></div>
  <p class="sources">${line("train", "The training function")}</p>`);

const reverse = () => chapter("reverse", "One jump, or many small steps", `
  <div class="two"><div class="prose"><p>So far the network guessed the noise once and all of it was removed. A diffusion model can also go back slowly: guess the noise, remove a little, add a pinch of fresh noise, and repeat down to step 0.</p></div><p class="aside">Slow reverse sampling aims for a digit that looks real. It does not have to be the digit you started with. In the figure below, a 7 comes back looking like a 2.</p></div>
  <ol class="loop" aria-label="One step backwards">${[["Guess", "The network predicts the noise in the image."], ["Remove a little", "That gives the mean of the next image."], ["Add a pinch", "Fresh random noise, and none at step 0."], ["Repeat", "Until step 0, then clip to the range 0 to 1."]].map(([a, b]) => `<li><h3>${a}</h3><p>${b}</p></li>`).join("")}</ol>
  ${figure("reverse", "Eight test digits: the originals, the same digits at step 199, and the result of going back through all 200 steps. Several results are different digits.", "Eight digits, corrupted to step 199 and brought back through every step. An illustration, not an evaluation.")}${kind("recorded")}
  <div class="exhibit" data-reverse><div class="controls">${choice("reverse-measure", "Measure", [["mse", "Error"], ["ssim", "Similarity"]])}${choice("reverse-model", "Network", [["Transformer", "CNN + Transformer"], ["CNN", "CNN"]])}</div><p class="models"><span data-model="single">One jump</span><span data-model="many">Many small steps</span></p><div data-chart>${reverseChart("mse", "Transformer")}</div>${says(reverseSays("mse", "Transformer"), "data-reverse-says")}${kind("recorded", "A separate test on 128 images with one random path each. Do not compare these values with the 10,000-image scores above.")}</div>
  ${table("Every value in this test", ["Start", "Network", "Method", "Error (MSE)", "Similarity (SSIM)"], d.reverse.map((r) => [String(r.timestep), r.model === "CNN" ? "CNN" : "CNN + Transformer", r.method === "Single-step" ? "One jump" : "Many small steps", r.mse.toFixed(6), r.ssim.toFixed(6)]))}
  <div class="two"><div class="prose maths"><p class="formula">μ = (x<sub>t</sub> − β<sub>t</sub> / √(1 − ᾱ<sub>t</sub>) · ε<sub>guess</sub>) / √(1 − β<sub>t</sub>)</p><p class="formula">x<sub>t−1</sub> = μ + √v<sub>t</sub> · z</p></div><div class="prose"><p>ε<sub>guess</sub> is the noise the network predicts, z is fresh random noise, and v<sub>t</sub> = β<sub>t</sub> (1 − ᾱ<sub>t−1</sub>) / (1 − ᾱ<sub>t</sub>) is how much of it to add.</p><p class="aside">One jump may win on pixel error because it can settle for a blurred average of several possible digits. I did not test that explanation.</p></div></div>
  <p class="sources">${line("reverse", "The reverse loop")}${file("results/reverse.csv", "results/reverse.csv")}</p>`);

const limits = () => chapter("limits", "What this does not show", `
  <div class="two even"><div><h3>Limits of this study</h3><ul class="list"><li><b>Size.</b> The network with a Transformer has 19% more parameters. No CNN of the same size was trained.</li><li><b>One run.</b> Each network was trained once. A different random seed might change the order.</li><li><b>No test of significance.</b> I measured averages, not how far they could move.</li><li><b>One simple dataset.</b> MNIST digits are small, centred and grey.</li><li><b>One definition of a stroke.</b> Any pixel above zero counts, faint edges included.</li><li><b>Pixels, not reading.</b> Nobody was asked whether the digits can be read.</li></ul></div>
  <div><h3>What I would do next</h3><p class="note">Proposed. None of this has been done.</p><ol class="list numbered"><li>Train a CNN with the same number of parameters.</li><li>Repeat both over several seeds.</li><li>Put paired bootstrap intervals on every difference.</li><li>Remove parts of the Transformer one at a time.</li><li>Move the threshold that separates stroke from background.</li><li>Check whether a classifier still reads the cleaned digits correctly.</li><li>Measure time and memory.</li></ol></div></div>
  <p class="verdict">Adding a Transformer made these reconstructions better overall. Whether it preserves handwriting depends on the noise level, and on how much you decide the handwriting should count.</p>`);

const evidence = () => {
  const groups = {}; for (const x of manifest.claims) (groups[x.source] ??= []).push(x);
  return chapter("evidence", "Check it yourself", `
  <div class="two even"><div><h3>The work</h3><ul class="links"><li>${out(d.repository, "The repository")}</li><li>${file("denoising.ipynb", "The notebook, with its original outputs")}</li><li>${file("docs/TECHNICAL.md", "Technical notes")}</li><li>${file("requirements.txt", "Requirements")}</li></ul></div>
  <div><h3>The numbers</h3><ul class="links"><li>${file("results/denoising.csv", "Reconstruction scores")}</li><li>${file("results/entropy.csv", "Attention entropy")}</li><li>${file("results/reverse.csv", "Reverse diffusion")}</li><li>${out(`${d.repository}/tree/${d.revision}/figures`, "Original figures")}</li><li>${file("scripts/check_results.py", "Script that checks the numbers")}</li><li>${file("scripts/smoke_test.py", "Quick test that the code runs")}</li></ul></div></div>
  <div class="two even"><div class="prose"><h3>My part</h3><p>Individual coursework for CSC345, Big Data and Machine Learning, at Swansea University, December 2026. The study, the notebook and its explanations are mine. It is not a published paper and does not claim a new method.</p><h3 class="after">Help I had</h3><p>The documentation, the checks and the packaging of the repository were prepared with AI assistance. So was this page.</p></div>
  <div class="prose"><h3>What is missing</h3><p>The trained weights and the dataset are not in the repository, so nothing on this page runs a network. The quick test only shows that the code runs. It does not repeat the 50 epochs.</p><p>No raw arrays were saved. The digits on the pin board are read from the pixels of my printed figure.</p></div></div>
  <h3 class="sub">Run the checks</h3><pre tabindex="0"><code>git clone ${d.repository}
cd mnist-diffusion-transformer
python -m venv .venv
python -m pip install -r requirements.txt
python scripts/check_results.py
python scripts/smoke_test.py</code></pre>
  <h3 class="sub">The evidence manifest</h3><p>${manifest.claims.length} claims, each with its value, unit, images, source file, revision and limits. <a href="/research/diffusion/manifest.json" download="diffusion-evidence-manifest.json">Download it as JSON</a></p>
  ${table("Read the manifest here", ["Claim", "Value", "Measured on", "Limits"], Object.entries(groups).flatMap(([path, list]) => list.map((x, i) => [`${esc(x.claim)}${i ? "" : ` <small>${esc(path)}</small>`}`, `${minus(x.value)} ${esc(x.unit)}`, esc(x.subset), esc(x.limitations)])))}
  <p class="note">Read at revision <code>${d.revision.slice(0, 10)}</code>. References: Ho and others, 2020, on denoising diffusion. Vaswani and others, 2017, on attention. Ronneberger and others, 2015, on U-Net. LeCun and others, on MNIST.</p>`);
};

export const page = () => `<a class="skip" href="#summary">Skip to the study</a>
<header class="bar">${trail("Diffusion")}<nav aria-label="Chapters"><button type="button" class="menu" aria-expanded="false" aria-controls="chapters">Chapters</button><ul id="chapters">${CHAPTERS.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join("")}</ul></nav></header>
<main>
<section class="opening" id="opening" aria-labelledby="title">
  <div class="scene" data-stage="opening"><picture><source media="(max-aspect-ratio: 1/1)" srcset="./board-tall.webp"><img src="./board-wide.webp" width="1920" height="1080" alt="A board of steel pins with ceramic tips. The raised pins form a handwritten 7." fetchpriority="high"></picture><canvas aria-hidden="true"></canvas></div>
  <div class="title"><h1 id="title" tabindex="-1">Does attention preserve <em class="red">handwriting?</em></h1><p class="subtitle">Investigating Transformer-based feature refinement in diffusion models for handwritten digit denoising.</p>
  <p class="meta">Individual coursework, Swansea University, December 2026. Computer vision and deep learning in PyTorch.</p>
  <p class="doors"><a href="#noise" class="main">Try the pin board</a><a href="#average">See what the average hides</a><a href="${d.repository}" rel="noreferrer">GitHub</a></p><p class="acts"><button type="button" data-hold hidden>Pause the board</button></p></div>
</section>
<section class="intro"><p>I compared two neural networks reconstructing the same handwritten digits. Adding a Transformer improved the overall reconstruction at every tested noise level. But the handwritten strokes themselves sometimes became less accurate.</p></section>
${summary()}
<aside class="legend" aria-label="Three kinds of evidence"><p>Every exhibit below says what kind of evidence it is.</p>${Object.keys(KINDS).map((k) => kind(k)).join("")}</aside>
${[pins, results, average, network, attention, training, reverse, limits, evidence].map((x) => x()).join("\n")}
</main>
${further("/research/diffusion")}
<footer><p>Individual coursework for CSC345 at Swansea University.</p><p class="doors"><a href="/#diffusion">See this in its bubble</a><a href="/overview">Academic overview</a><a href="/contact">Contact</a></p></footer>`;
