# AI Image Analyzer

Upload an image or paste a link, ask a question about it, and get an answer from the Gemini API.

## Features

- Image upload (JPG, PNG, WebP, up to 3 MB) or image link
- Form validation with Formik and Yup
- Server-side API route that keeps the API key private
- File type and size checks on the client and the server
- Rate limiting (5 requests per minute per IP)
- Loading, error and copy-answer states

## Tech stack

Next.js (App Router), Gemini API, Formik, Yup, Tailwind CSS, React Icons

## Run locally

1. Clone the repository and run `npm install`.
2. Create a `.env.local` file in the project root:

```
GEMINI_API_KEY=your_key
GEMINI_MODEL=gemini-3.5-flash
```

3. Run `npm run dev`.
4. Open http://localhost:3000.

Get a free key at https://aistudio.google.com/apikey

## How it works

The browser sends the image and the question to `/api/vision`. The server validates the input, applies the rate limit, and calls the Gemini API with the secret key. The answer is returned and shown on the page.

## Project structure

- `app/page.tsx`: the form and the user interface
- `app/api/vision/route.js`: the API route that calls Geminigit add .