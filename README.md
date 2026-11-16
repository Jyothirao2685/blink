# ⚡ Blink CLI (`blinkhost`)

> Instant, zero-signup ephemeral frontend hosting CLI. Deploy static websites in seconds with automatic teardown after 15, 35, or 45 minutes.

[![npm version](https://img.shields.io/npm/v/blinkhost.svg)](https://npmjs.org/package/blinkhost)
[![license](https://img.shields.io/npm/l/blinkhost.svg)](LICENSE)

---

## Features

- 🚀 **Zero Signup Required**: No account, no API keys, no credentials needed.
- ⏳ **Ephemeral by Design**: Choose 15, 35, or 45-minute TTL. Sites automatically self-destruct.
- 📁 **Auto-Detection**: Automatically finds `dist/`, `build/`, `out/`, `public/`, or current directory.
- ⚡ **Instant Deployments**: Deploy, update, and replace active previews seamlessly without managing API keys.
- 📋 **Auto-Clipboard**: Instantly copies the live URL to your clipboard.
- 📱 **Mobile QR Code**: Optional `--qr` flag generates a terminal QR code for phone testing.
- 🛡️ **Safe & Fast**: Only uploads static web assets (rejects server executables).

---

## Quick Start

You can run Blink without installing it:

```bash
npx blinkhost
```

Or install it globally:

```bash
npm install -g blinkhost
```

---

## Usage

### 1. Basic Deployment
Run `blink` inside any frontend project (React, Vue, Svelte, Vite, Astro, Next.js static export, or plain HTML):

```bash
blink
```

Blink will:
1. Auto-detect your build folder (`dist`, `build`, `out`, `public`, etc.).
2. Ask you to pick a TTL (15, 35, or 45 minutes) if run interactively.
3. Upload your site, display your live URL, and copy it to your clipboard.

### 2. Specify Directory
```bash
blink ./my-app/dist
```

### 3. Set Duration Flag
Skip the interactive prompt by setting the duration:

```bash
blink -t 35    # 35 minutes
blink -t 45    # 45 minutes
```

### 4. Custom Subdomain Alias
```bash
blink --name my-portfolio
```

### 5. Display Mobile QR Code
```bash
blink --qr
```

### 6. Auto-Replace Active Site
If you already have an active deployment and want to overwrite it without the interactive confirmation:

```bash
blink --replace
```

---

## Other Commands

### Check Deployment Status
View your active site URL, expiration timestamp, and time remaining:

```bash
blink status
```

### Delete Active Deployment Early
Permanently tear down your active deployment before the timer runs out:

```bash
blink delete
# or
blink destroy
```

---

## Environment Variables

| Variable | Description | Default |
| :--- | :--- | :--- |
| `BLINK_SERVER_URL` | Custom Blink server instance URL | `http://localhost:3000` |

---

## Development

```bash
# Clone the repository
git clone https://github.com/Jyothirao2685/blink.git
cd blink

# Install dependencies
npm install

# Build CLI
npm run build

# Link locally for testing
npm link
```

---

## License

MIT
