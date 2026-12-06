/*
<!doctype html>
<html lang="en" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${pageTitle}</title>
    <link rel="icon" type="image/png" href="/favicon.png" />
    <script type=module>var d=await(await fetch(${JSON.stringify(dataPath)})).bytes(),v=new Uint32Array(d.buffer);window.l=i=>d.subarray(v.at(i),v.at(i+1));eval(new TextDecoder().decode(l(0)))</script>
  </head>
  <body style="background-color:black"></body>
</html>
*/
export function packIntoBootstrapDocument(dataPath: string, pageTitle: string) {
  return `<!doctypehtml><html class="dark"lang="en"><meta charset="UTF-8"><meta content="width=device-width,initial-scale=1"name="viewport"><title>${pageTitle}</title><link href="/favicon.png"rel="icon"type="image/png"><script type="module">var d=await(await fetch(${JSON.stringify(dataPath)})).bytes(),v=new Uint32Array(d.buffer);window.l=i=>d.subarray(v.at(i),v.at(i+1));eval(new TextDecoder().decode(l(0)))</script><body style="background-color:#000">`;
}

export async function packAssets(assets: Uint8Array[]) {
  const assetsSize = assets.reduce((size, item) => size + item.length, 0);
  const indexesSize = (assets.length + 1) * 4;

  const fullSize = assetsSize + indexesSize;
  const bufferSize = fullSize + ((4 - (fullSize % 4)) % 4);

  const buffer = new Uint8Array(bufferSize);
  const indexes = new Uint32Array(buffer.buffer);

  {
    let indexesIndex = 0;
    let wouldBeIndex = indexesSize;

    indexes[indexesIndex++] = wouldBeIndex;

    for (const asset of assets) {
      wouldBeIndex += asset.length;
      indexes[indexesIndex++] = wouldBeIndex;
    }
  }

  {
    let index = indexesSize;

    for (const asset of assets) {
      buffer.set(asset, index);
      index += asset.length;
    }
  }

  return buffer;
}
