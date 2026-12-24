# Dev Input Lab

Live site: https://idiotlabs.github.io/oss-tools/

A dependency-free static toolkit for multilingual input testing. The home page links to a CSV fixture library and a local IME event recorder.

## Run locally

Development requires Node.js 22+ and Python 3.9+. No package installation is needed.

```sh
npm run serve
# Open http://localhost:8080/
npm test
```

The optional Chromium smoke test runs the site beneath `/oss-tools/` and exercises filtering, downloads and a synthetic composition sequence.

```sh
CHROME_BIN="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node tests/browser.mjs
```

## GitHub Pages

Publish the contents of this directory as the Pages artifact root. Relative URLs support a project path such as `https://OWNER.github.io/oss-tools/` or a domain root. Include the hidden `.nojekyll` file. No server-side code, API keys or build step is required.

For a dedicated repository, use Settings → Pages → Deploy from a branch and select the branch and root directory containing these files. In a monorepo, configure a Pages workflow to upload `oss-tools/` as the Pages artifact. Deployment requires the repository owner's approval and is not performed by this project.

Each tool has a separate HTML page, descriptive title and description, and crawlable navigation. The CSV catalog and download links are present in HTML without JavaScript. Canonical links and the sitemap use the live site URL above.

## CSV fixtures

The 15 CSV files and JSON expectations are copied byte-for-byte from the MIT-licensed `oss-03-csv-locale-lab` fixtures. The manifest names each encoding and delimiter. Download the CSV as bytes and use the declared encoding in your importer. The JSON contains expected arrays of cells, including the header row. CP949 extension characters require a decoder that supports the full code page. Encoding detection is outside the tool's scope.

## IME recordings

Select language, scenario and optional environment details, start recording, then use your operating system's input method to type the displayed synthetic phrase. Finish and download the JSON. For title change, move focus to the second field after confirming the title. For cancel, cancel the composition with your IME. The recorder exports schema version 1 compatible with `ime-atlas validate FILE`, `ime-atlas outcome FILE` and `ime-atlas compare REFERENCE ACTUAL` from `oss-04-ime-atlas`. A local reference can also be compared in the browser.

The recorder captures only allowlisted event types, field names, composition flags, categorized value states, Enter/Escape intent and input types. It never exports typed text, general key values, timestamps or clipboard data. Recording and comparison run in the browser. Recording data is never submitted. Optional aggregate analytics are described below. Recordings are marked `recorded` with review count zero. Actual event ordering depends on the OS, browser and IME. Synthetic browser tests do not establish real IME compatibility.

## Verification and licensing

`npm test` checks the record schema, privacy filtering, fixture decoding and static links. The optional browser smoke test uses a temporary Chromium profile and local server. CSV fixtures and IME schema/recorder code originate in the sibling MIT-licensed OSS packages. See `LICENSE`.

## Integration guides

[Choose a runnable example](https://idiotlabs.github.io/oss-tools/#guides) for CSV encoding, IME confirmation, Unicode backspace, streaming Markdown, SSE chunk boundaries or Korean search. Download a single example and run it in a disposable project with the dependencies shown. The JavaScript examples target Node 22+, the Python example targets Python 3.10+, and the Dart example needs an existing Dart 3.4+ project.

Edit the code samples and page definitions under `guides/`, then run `python3 guides/build.py` and `npm test`. Commit the generated HTML and sitemap along with the source. Pages serve the examples as text for download. No user input is uploaded.

## Optional analytics

On the public Pages site, Google Analytics loads only after the visitor chooses Allow. Decline keeps the tag unloaded. Analytics settings in the footer lets visitors revoke consent. A browser privacy signal (GPC or Do Not Track) disables measurement. The choice is stored in local storage. The site sets a 90-day lifetime for its analytics cookies.

The tag measures page views, referrer origin, CSV and expected JSON downloads, guide downloads, successful install command copies, IME export button clicks and links to GitHub and package registries. It receives standard browser and connection information. It does not receive text, file contents, filenames, recordings, input events or search terms from our instrumentation. Enhanced measurement must stay off on this stream. Counts reflect consenting browsers and download intent only. They cannot confirm package adoption.
