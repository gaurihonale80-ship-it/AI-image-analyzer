"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { FaMagic, FaRegCopy, FaCheck, FaRegImage } from "react-icons/fa";

const SAMPLE_IMAGE = "https://picsum.photos/id/237/600/400";
const MAX_BYTES = 3 * 1024 * 1024; // 3 MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const QUICK_QUESTIONS = [
  "Describe this image",
  "What objects can you see?",
  "Read any text in the image",
  "What mood does it have?",
];

const fieldClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 " +
  "placeholder:text-slate-400 outline-none transition " +
  "focus:border-[#2B50E6] focus:ring-2 focus:ring-[#2B50E6]/25";

const linkButtonClass =
  "font-medium text-[#2B50E6] underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-[#2B50E6]";

export default function Home() {
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [fileName, setFileName] = useState("");
  const [fileError, setFileError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const formik = useFormik({
    initialValues: { imageUrl: "", imageData: "", question: "" },
    validationSchema: Yup.object({
      imageUrl: Yup.string()
        .url("Enter a full link starting with https://")
        .when("imageData", {
          is: (value: string) => !value,
          then: (schema) =>
            schema.required("Add an image link or upload an image"),
        }),
      imageData: Yup.string(),
      question: Yup.string()
        .min(3, "Write at least 3 characters")
        .required("Ask a question"),
    }),
    onSubmit: async (values, { setSubmitting }) => {
      setResult("");
      setError("");
      try {
        const res = await fetch("/api/vision", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(values),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setResult(data.result);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong");
      } finally {
        setSubmitting(false);
      }
    },
  });

  const previewSrc = formik.values.imageData || formik.values.imageUrl;
  const showImage =
    Boolean(previewSrc) && !formik.errors.imageUrl && !imgFailed;

  function clearFile() {
    setFileName("");
    setFileError("");
    formik.setFieldValue("imageData", "");
  }

  function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setFileError("");

    if (!ALLOWED_TYPES.includes(file.type)) {
      setFileError("Use a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setFileError("Image is too large. The maximum size is 3 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setImgFailed(false);
      setFileName(file.name);
      formik.setFieldValue("imageUrl", "");
      formik.setFieldValue("imageData", String(reader.result));
    };
    reader.onerror = () =>
      setFileError("Could not read that file. Try another image.");
    reader.readAsDataURL(file);
  }

  async function copyAnswer() {
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard not available
    }
  }

  return (
    <main className="min-h-screen bg-[#F3F5F8] text-slate-900">
      <div className="mx-auto max-w-5xl px-5 py-10 sm:py-14">
        <header className="mb-10 max-w-xl">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Image Analyzer
          </h1>
          <p className="mt-3 text-lg leading-relaxed text-slate-600">
            Upload an image or paste a link, ask a question about it, and get an
            answer in seconds.
          </p>
        </header>

        <div className="grid gap-8 md:grid-cols-2 md:gap-10">
          <form onSubmit={formik.handleSubmit} className="space-y-6" noValidate>
            <div>
              <label htmlFor="imageUrl" className="mb-1.5 block text-sm font-medium">
                Image link
              </label>
              <input
                id="imageUrl"
                name="imageUrl"
                placeholder="https://example.com/photo.jpg"
                className={fieldClass}
                value={formik.values.imageUrl}
                onChange={(e) => {
                  setImgFailed(false);
                  if (formik.values.imageData) clearFile();
                  formik.handleChange(e);
                }}
                onBlur={formik.handleBlur}
              />
              {formik.touched.imageUrl && formik.errors.imageUrl && (
                <p className="mt-1.5 text-sm text-red-700">
                  {formik.errors.imageUrl}
                </p>
              )}

              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className={linkButtonClass}
                >
                  Upload from your computer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setImgFailed(false);
                    clearFile();
                    formik.setFieldValue("imageUrl", SAMPLE_IMAGE);
                  }}
                  className={linkButtonClass}
                >
                  Use a sample image
                </button>
              </div>

              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFile}
                className="hidden"
              />

              {fileName && (
                <p className="mt-2 text-sm text-slate-600">
                  Using uploaded file:{" "}
                  <span className="font-medium text-slate-900">{fileName}</span>{" "}
                  <button type="button" onClick={clearFile} className={linkButtonClass}>
                    Remove
                  </button>
                </p>
              )}
              {fileError && (
                <p className="mt-2 text-sm text-red-700">{fileError}</p>
              )}
            </div>

            <div>
              <label htmlFor="question" className="mb-1.5 block text-sm font-medium">
                Your question
              </label>
              <input
                id="question"
                name="question"
                placeholder="What is in this image?"
                className={fieldClass}
                value={formik.values.question}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
              {formik.touched.question && formik.errors.question && (
                <p className="mt-1.5 text-sm text-red-700">
                  {formik.errors.question}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                {QUICK_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => formik.setFieldValue("question", q)}
                    className={
                      "rounded-full border px-3 py-1 text-sm transition focus-visible:outline-2 focus-visible:outline-[#2B50E6] " +
                      (formik.values.question === q
                        ? "border-[#2B50E6] bg-[#E4EAFB] text-[#1D3BB3]"
                        : "border-slate-300 bg-white text-slate-700 hover:border-slate-400")
                    }
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={formik.isSubmitting}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2B50E6] px-5 py-3 font-medium text-white transition hover:bg-[#2344c4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2B50E6] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {formik.isSubmitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none" />
                  Analyzing
                </>
              ) : (
                <>
                  <FaMagic aria-hidden /> Analyze image
                </>
              )}
            </button>
          </form>

          <div className="space-y-6">
            <div className="overflow-hidden rounded-2xl border border-slate-300 bg-white">
              {showImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewSrc}
                  alt="The image you want analyzed"
                  onError={() => setImgFailed(true)}
                  className="max-h-[420px] w-full bg-slate-100 object-contain"
                />
              ) : (
                <div className="flex aspect-[4/3] flex-col items-center justify-center gap-3 bg-slate-100 p-6 text-center text-slate-500">
                  <FaRegImage className="h-8 w-8" aria-hidden />
                  <p className="max-w-[16rem] text-sm">
                    {imgFailed
                      ? "This link doesn't open as an image. Use a direct link that ends in .jpg, .png or .webp."
                      : "Your image appears here once you add a link or upload a file."}
                  </p>
                </div>
              )}
            </div>

            <div aria-live="polite">
              {formik.isSubmitting && (
                <div className="space-y-3 rounded-2xl border border-slate-300 bg-white p-5">
                  <div className="h-3 w-1/3 animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
                  <div className="h-3 w-full animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
                  <div className="h-3 w-5/6 animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
                  <p className="pt-1 text-sm text-slate-500">
                    The first request can take up to 30 seconds.
                  </p>
                </div>
              )}

              {result && !formik.isSubmitting && (
                <div className="rounded-2xl border border-slate-300 bg-white p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="font-medium">Answer</h2>
                    <button
                      type="button"
                      onClick={copyAnswer}
                      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-[#2B50E6]"
                    >
                      {copied ? (
                        <FaCheck aria-hidden />
                      ) : (
                        <FaRegCopy aria-hidden />
                      )}
                      {copied ? "Copied" : "Copy answer"}
                    </button>
                  </div>
                  <p className="max-w-prose whitespace-pre-wrap leading-relaxed text-slate-800">
                    {result}
                  </p>
                </div>
              )}

              {error && !formik.isSubmitting && (
                <div
                  role="alert"
                  className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-900"
                >
                  <h2 className="font-medium">
                    The image couldn&apos;t be analyzed
                  </h2>
                  <p className="mt-1 text-sm">{error}</p>
                  <p className="mt-2 text-sm text-red-800">
                    Check the image and try again.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
