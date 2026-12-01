# Cipher Lab

An interactive website for learning how encryption works. Choose a cipher, enter a message and a key, and watch each step that turns plaintext into ciphertext and back again.

It includes two ciphers:

| Cipher | Type | Works on | Year |
| --- | --- | --- | --- |
| **Playfair** | Classical substitution cipher | Pairs of letters | 1854 |
| **DES** (Data Encryption Standard) | Modern block cipher | 64-bit blocks | 1977 |

Everything runs in the browser. Messages and keys are never sent to a server.

## Features

### Home screen
- Pick between the Playfair and DES ciphers.
- Cybersecurity-inspired design with an animated Matrix-style code rain background.

### Playfair cipher
- Encrypt and decrypt with any keyword.
- Builds the 5 × 5 key square and highlights the letters that came from the keyword.
- Animates the row, column and rectangle rules on the square.
- Lists every letter pair with the rule used, its result and an explanation.

### DES cipher
- Encrypt and decrypt, with the key and plaintext entered as text or hex.
- Walks through 21 stages: input, round keys, initial permutation, 16 rounds, final swap and final permutation.
- Shows each round as a diagram and bit by bit: expansion, XOR with the round key, S-boxes and permutation.
- Table of all 16 rounds with the round key, both halves, all 64 bits and how many bits changed.
- Hover over a bit in a permutation to see where it moves.
- Click an S-box to see how its row and column give the output.
- Random key generator, built-in textbook example and a weak key warning.
- Clear messages for invalid keys or input.

### Both ciphers
- Play, pause, step forward or back, restart and change the speed.
- Copy the result with one click.
- A notes window that explains the main terms.
- Responsive layout, and support for the reduced-motion setting.

## Technologies

| Technology | Used for |
| --- | --- |
| **HTML5** | Page structure, SVG diagrams and dialogs |
| **CSS3** | Theme, grid layouts, animations and responsive design |
| **JavaScript (ES modules)** | Cipher algorithms, walkthroughs and interaction |
| **D3.js 7.9** (loaded from a CDN) | Drawing and animating the Playfair key square |
| **Canvas API** | Code rain background |
| **Web Crypto API** | Generating random DES keys (`crypto.getRandomValues`) |

There is no framework, build step or package to install. Both ciphers are written from scratch, without an encryption library.

## Running the project

The cipher pages use JavaScript modules, so they need a local web server. Opening the HTML files directly will not work.

```bash
git clone https://github.com/JVNV13/PLAYFAIR-CIPHER.git
cd PLAYFAIR-CIPHER
python -m http.server 8000 -d "playfair cipher"
```

Then open <http://localhost:8000>.

You can also open the `playfair cipher` folder in VS Code and use the Live Server extension. The Playfair page needs an internet connection to load D3.js.

## How to use it

1. Choose a cipher on the home screen.
2. Enter a key and a message.
3. Choose **Encrypt** or **Decrypt**.
4. Press the run button (**ERZA3** on the Playfair page, **Run DES** on the DES page).
5. Press play, or step through at your own pace.

### Keyboard shortcuts

These work when you are not typing in a field.

| Key | Action |
| --- | --- |
| `Space` | Play or pause |
| `→` | Next step |
| `←` | Previous step |
| `R` | Restart |

## Examples to try

| Cipher | Key | Plaintext | Ciphertext |
| --- | --- | --- | --- |
| Playfair | `MONARCHY` | `HELLO` | `CFSUPM` |
| DES (text) | `SECURITY` | `HELLO DES` | `DB9460161375AD7F 9C7C984BBA2859C2` |
| DES (hex) | `133457799BBCDFF1` | `0123456789ABCDEF` | `85E813540F0AB405` |

## How the ciphers work

### Playfair

1. The keyword fills a 5 × 5 square, followed by the remaining letters. I and J share a cell.
2. The message is split into pairs. Repeated letters are separated by X (or Q for XX), and a single last letter gets an X.
3. Each pair follows one rule:
   - **Same row:** take the letter to the right of each.
   - **Same column:** take the letter below each.
   - **Rectangle:** keep the row and swap columns.
4. Decryption moves left and up instead. The rectangle rule stays the same.

### DES

1. The message is split into 64-bit blocks. Text is padded with PKCS#7.
2. The 64-bit key loses its 8 parity bits, and the remaining 56 bits produce sixteen 48-bit round keys.
3. The initial permutation (IP) shuffles the block, which is then cut into a left and a right half.
4. Each of the 16 rounds computes:
   - `L(i) = R(i-1)`
   - `R(i) = L(i-1) XOR f(R(i-1), K(i))`
5. The two halves swap, and the final permutation (FP) gives the output block.
6. Decryption repeats the same steps with the round keys in reverse order.

## Project structure

```text
playfair cipher/
├── index.html        Home screen
├── playfair.html     Playfair page
├── des.html          DES page
├── css/
│   ├── style.css     Shared theme and Playfair layout
│   └── des.css       Navigation, home screen and DES layout
└── js/
    ├── cipher.js     Playfair algorithm
    ├── main.js       Playfair visualization
    ├── des.js        DES algorithm
    ├── des-main.js   DES visualization
    └── rain.js       Code rain background
```

## Limitations

- DES encrypts each block separately (ECB mode), so identical blocks give identical ciphertext.
- Playfair supports the letters A–Z only. Spaces, numbers and symbols are removed.
- **For learning only.** Neither cipher is secure today. Real systems should use a modern cipher such as AES.

## Author

Created by **JANA** ([@JVNV13](https://github.com/JVNV13)).
