"use client";
import React, { useEffect, useState } from 'react'
import ReCAPTCHA from 'react-google-recaptcha'
import { Category } from "@/interfaces/category";
import { Product } from "@/interfaces/product";
import SinglePriceContactComponent from "@/components/single-price-contact-component";
import MultiPriceContactComponent from "@/components/multi-price-contact-component";
import { getSettings } from "@/utilities/get-settings";

const ContactForm = ({productCategories}:{productCategories: Array<Category>}) => {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [deliveryMethod, setDeliveryMethod] = useState('')
  const [requestedProducts, setRequestedProducts] = useState<Array<string>>([])
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [numDots, setNumDots] = useState(0);

  const reCaptchaRef = React.useRef<ReCAPTCHA>(null);

  const { apiUrl, recaptchaSiteKey } = getSettings();
  const notSentMessage = "Sorry, your message wasn't sent. Please check your details and try again. "
    + "If it keeps happening, contact me on Instagram or Facebook (links at the bottom of this page)."

  useEffect(() => {
    // Only activate the timer if the submitting process is going on.
    if (!submitting) {
      return () => {};
    }
    // This timer will allow for a simple 'Submitting...' status message where the dots range from 0-3 in loop.
    const interval = setInterval(() => {
      setNumDots(prev => prev >= 3 ? 0 : prev + 1);
    }, 200);

    return () => {
      setNumDots(0);
      clearInterval(interval);
    }
}, [submitting]);

  const handleCheckboxChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.checked && !requestedProducts.includes(event.target.id)) {
      setRequestedProducts(prev => [...prev, event.target.id]);
    } else {
      setRequestedProducts(prev => prev.filter(product => product !== event.target.id));
    }
  }

  const handleRadioButtonChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setDeliveryMethod(event.target.value);
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    setSubmitting(true);
    e.preventDefault()
    
    let hasError: boolean = false;

    // Go through basic validation first
    if (!hasError && (firstName.length === 0 || firstName.length > 256)) {
      alert('A First Name between 1 and 256 characters is required.');
      hasError = true;
    }

    if (!hasError && (lastName.length === 0 || lastName.length > 256)) {
      alert('A Last Name between 1 and 256 characters is required.');
      hasError = true;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!hasError && (email.length === 0 || email.length > 256 || !emailRegex.test(email))) {
      alert('A valid Email Address between 1 and 256 characters is required.');
      hasError = true;
    }

    if (!hasError && (message.length === 0 || message.length > 1024)) {
      alert('A Message between 1 and 1024 characters is required.');
      hasError = true;
    }

    if (!hasError && !Array.isArray(requestedProducts)) {
      alert('Requested products collection is required.');
      hasError = true;
    }

    // Finally obtain the recaptcha token.
    let recaptcha = null
    try {
      const captcha = reCaptchaRef.current;
      if (!captcha) {
        throw new Error("reCAPTCHA is not ready.");
      }
      captcha.reset();
      recaptcha = await captcha.executeAsync();
    } catch (error) {
      console.log('Error retrieving recaptcha token ', error);
    }

    if (!hasError && !recaptcha) {
      console.log('Recaptcha value was not provided.');
      alert(notSentMessage);
      hasError = true;
    }

    if (hasError) {
      setSubmitting(false);
      return;
    }

    const data = { firstName, lastName, email, message, deliveryMethod, requestedProducts, recaptcha }
    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        mode: 'cors',
        cache: 'no-cache',
        body: JSON.stringify(data)
      });
      // fetch only rejects when there is no answer at all, so an error status has to be checked for here.
      if (!response.ok) {
        throw new Error(`The API answered with status ${response.status}.`);
      }
      setSubmitted(true);
    } catch (error) {
      console.log('Error sending contact request ', error);
      alert(notSentMessage);
    } finally {
      setSubmitting(false);
    }
  }
  return (
    <div>
      <form className={`${submitted && "hidden"}`} action={apiUrl} onSubmit={handleSubmit} method="POST">
        <div>Contact me if you want some sweet treats!</div>
        <div className="grid grid-cols-[1fr,3fr] grid-rows[auto,auto,auto,auto,auto,auto,auto,auto,auto] mt-5 text-left">
          <div className="text-left my-auto md:text-lg text-sm">First Name:<span className="text-red-600">*</span></div>
          <div className="col-start-2 pt-1">
            <input type="text" className="form-control h-8 md:w-72 w-60 px-2 border-[1px] border-black bg-[#FFC8DD] rounded-md" value={firstName} onChange={(e) => setFirstName(e.target.value)} maxLength={256} required/><br/>
          </div>

          <div className="row-start-2 text-left my-auto md:text-lg text-sm">Last Name:<span className="text-red-600">*</span></div>
          <div className="row-start-2 col-start-2 pt-1">
            <input type="text" className="form-control h-8 md:w-72 w-60 px-2 border-[1px] border-black bg-[#FFC8DD] rounded-md" value={lastName} onChange={(e) => setLastName(e.target.value)} maxLength={256} required/><br/>
          </div>

          <div className="row-start-3 text-left my-auto md:text-lg text-sm">Email:<span className="text-red-600">*</span></div>
          <div className="row-start-3 col-start-2 pt-1">
            <input type="email" className="form-control h-8 md:w-72 w-60 px-2 border-[1px] border-black bg-[#FFC8DD] rounded-md" value={email} onChange={(e) => setEmail(e.target.value.trim())} maxLength={256} required/><br/>
          </div>

          <div className="row-start-4 text-left pt-2 md:text-lg text-sm">Details:<span className="text-red-600">*</span></div>
          <div className="row-start-4 col-start-2 pt-1">
            <textarea rows={5} className="form-control md:w-96 w-60 px-2 pt-1 border-[1px] border-black bg-[#FFC8DD] rounded-md placeholder:italic placeholder:text-sm" value={message} onChange={(e) => setMessage(e.target.value)} maxLength={10*1024} placeholder="Please include any additional details about your order, including the required date and time you need it by." required/><br/>
          </div>

          <div className="row-start-5 col-span-2 text-left md:text-lg text-sm mt-2">Delivery & Pick-up:<span className="text-red-600">*</span></div>
          <div className="row-start-6 col-span-2 pt-1 text-sm ml-4">
            <div>
                <label>
                  <input type="radio" id="delivery-west" value="Delivery Hamilton West" name="delivery" onChange={handleRadioButtonChange} required />
                  <span className="ml-2">Delivery Hamilton West ($15)</span>
                </label>
                <br />
                <label>
                  <input type="radio" id="delivery-east" value="Delivery Hamilton East" name="delivery" onChange={handleRadioButtonChange} required />
                  <span className="ml-2">Delivery Hamilton East ($10)</span>
                </label>
                <br />
                <label>
                  <input type="radio" id="pick-up" value="Pick-up" name="delivery" onChange={handleRadioButtonChange} required />
                  <span className="ml-2">Pick-up (Fairview Downs, Hamilton)</span>
                </label>
                <br />
                <label>
                  <input type="radio" id="unknown" value="Unknown" name="delivery" onChange={handleRadioButtonChange} required />
                  <span className="ml-2">Unknown</span>
                </label>                  
              </div>            
          </div>

          <div className="row-start-7 col-span-2 text-left md:text-lg text-sm mt-2">Requested Products:</div>
          <div className="row-start-8 col-span-2 pt-1">
            {productCategories.map((productCategory: Category) => {
              const items = productCategory.items.map((product: Product) => {
                return (
                  <div className="ml-4" key={`${product.name}`}>
                    {
                      product.prices.length === 1 && (
                        <SinglePriceContactComponent
                          product={product}
                          onCheckboxChange={handleCheckboxChange} />
                      )
                    }
                    {
                      product.prices.length > 1 && (
                        <MultiPriceContactComponent
                          product={product}
                          onCheckboxChange={handleCheckboxChange} />
                      )
                    }
                    <br />
                  </div>
                )
              })
              return (
                <div key={productCategory.name}>
                  <div className="font-bold text-sm">{productCategory.name}</div>
                  {items}
                </div>)
            })}
          </div>

          <ReCAPTCHA ref={reCaptchaRef} size="invisible" className="mr-0 ml-0" sitekey={recaptchaSiteKey} />          
          <div className="row-start-9 col-span-2 mt-2 text-center">
            <button type="submit" className={`clear-both cursor-pointer border-[1px] min-w-24 ${submitting && "text-left"} border-black bg-[#FFC8DD] px-2 py-1 rounded mt-1 hover:bg-yellow-50 disabled:bg-gray-300`} disabled={submitting}>{submitting ? `Sending${".".repeat(numDots)}` : "Submit"}</button>
            <br />
            <div className="text-xs text-gray-500 pt-1">
              This site is protected by reCAPTCHA and the Google
              <a className="text-blue-700" href="https://policies.google.com/privacy"> Privacy Policy</a> and
              <a className="text-blue-700" href="https://policies.google.com/terms"> Terms of Service</a> apply.
            </div>
          </div>
        </div>
      </form>
      <div className={`mt-2 md:text-lg ${!submitted && "hidden"}`}>
        Thank you. Your message has been sent.
      </div>      
    </div>
  )
}
export default ContactForm