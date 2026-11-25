import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import AboutPage from "@/app/about/page";
import HomePage from "@/app/page";
import CustomPage from "@/app/custom/page";
import NotFoundPage from "@/app/not-found";
import RootLayout from "@/app/layout";
import { getFaqs } from "@/utilities/get-faqs";
import { getProducts } from "@/utilities/get-products";
import { Category } from "@/interfaces/category";
import { Faq } from "@/interfaces/faq";
import "./app/globals.css";

function App() {
  const [products, setProducts] = useState<Array<Category>>();
  const [faqs, setFaqs] = useState<Array<Faq>>();
  const [loadError, setLoadError] = useState<string>();
  const path = window.location.pathname.replace(/\/+$/, "") || "/";

  useEffect(() => {
    if (path !== "/") {
      return;
    }

    let active = true;
    void Promise.all([getProducts(), getFaqs()])
      .then(([loadedProducts, loadedFaqs]) => {
        if (active) {
          setProducts(loadedProducts);
          setFaqs(loadedFaqs);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : String(error));
        }
      });

    return () => {
      active = false;
    };
  }, [path]);

  let page;
  if (path === "/") {
    page = loadError
      ? <p role="alert">Unable to load the site content: {loadError}</p>
      : products && faqs
        ? <HomePage products={products} faqs={faqs} />
        : <p>Loading site content...</p>;
  } else if (path === "/about") {
    page = <AboutPage />;
  } else if (path === "/custom") {
    page = <CustomPage />;
  } else {
    page = <NotFoundPage />;
  }

  return <RootLayout>{page}</RootLayout>;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
