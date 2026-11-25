import { Category } from "@/interfaces/category";
import { Faq } from "@/interfaces/faq";
import ContactForm from "@/components/contact-form";
import ProductsComponent from "@/components/products-component";

export default function Home({ products, faqs }: { products: Array<Category>; faqs: Array<Faq> }) {
  return (
    <div>
      <img src="/divider.svg" className="ml-auto mr-auto mt-5 mb-5" width="800" height="150" alt="Divider" />
      <div className="md:text-lg text-sm">
        Welcome to Bakeful!
        <br /><br />
        Baking + Grateful = Bakeful ❤️
        <br /><br />
        I&apos;m passionate about creating yummy homemade treats that you will love.
        <br /><br />
        Everything is baked to order, just for you 🎀
        <br /><br />
        <span className="text-sm font-bold italic">Note: My baking days are Monday through to Friday. Pick up and delivery is in Hamilton.</span>
      </div>
      <img id="about-bakeful" src="/divider.svg" className="ml-auto mr-auto mt-5 mb-0" width="800" height="150" alt="Divider" />
      <img src="/about-bakeful.png" className="-ml-4 mr-auto" width="800" height="400" alt="About Bakeful" />
      <img id="products" src="/divider.svg" className="ml-auto mr-auto mt-0 mb-5" width="800" height="150" alt="Divider" />
      <div className="text-lg font-bold text-center mb-2">Product Range</div>
      <div className="flex md:text-lg text-sm font-bold mb-5">
        <a href="/#cakes" className="flex-1 underline">Cakes</a>
        <a href="/#cheesecakes" className="flex-1 underline">Cheesecakes</a>
        <a href="/#brownies" className="flex-1 underline">Brownies</a>
        <a href="/#biscuits" className="flex-1 underline">Biscuits</a>
      </div>
      <ProductsComponent productCategories={products} />
      <img id="faq" src="/divider.svg" className="ml-auto mr-auto mt-5 mb-5" width="800" height="150" alt="Divider" />
      <div className="text-left">
        <div className="text-lg font-bold text-center mb-5">Frequently Asked Questions</div>
        {faqs.map((faq: Faq) => {
          return (
            <div key={faq.question} className="mb-2 whitespace-pre-wrap">
              <div className="font-bold">{faq.question}</div>
              <div className="text-sm">{faq.answer}</div>
            </div>         
          )
        })}
      </div>
      <img id="contact" src="/divider.svg" className="ml-auto mr-auto mt-5 mb-5" width="800" height="150" alt="Divider" />
      <ContactForm productCategories={products}/>
    </div>
  );
}
