const steps = [
  { title: "Place order", text: "Order via website or send me a message", pill: "bg-[#EAC8FE]", number: "text-[#EAC8FE]" },
  { title: "Order confirmed", text: "Details confirmed, payment received", pill: "bg-[#FEC8DC]", number: "text-[#FEC8DC]" },
  { title: "Goods baked", text: "Order is freshly made, just for you", pill: "bg-[#DCFEC8]", number: "text-[#DCFEC8]" },
  { title: "Pick up or delivery", text: "Order ready for pick up or delivery", pill: "bg-[#C8FEEA]", number: "text-[#C8FEEA]" },
];

const OrderStepsComponent = () => {
  return (
    // Safari stops announcing a list as one when its markers are hidden, unless it has this role.
    <ol role="list" aria-label="How ordering works" className="max-w-[660px] ml-auto mr-auto mt-7 mb-7 space-y-2">
      {steps.map((step, index) => {
        return (
          <li key={step.title} className={`flex items-center w-[95%] min-h-20 rounded-full pl-3 pr-6 py-1 md:pl-17 md:pr-8 odd:mr-auto even:ml-auto ${step.pill}`}>
            {/* The list already gives screen readers the number. */}
            <div aria-hidden="true" className={`flex shrink-0 items-center justify-center size-14 md:size-[74px] rounded-full bg-white font-bold text-2xl md:text-3xl ${step.number}`}>0{index + 1}</div>
            <div className="flex-1 pl-2">
              <div className="font-bold md:text-xl text-base">{step.title}</div>
              <img src="/divider.svg" className="ml-auto mr-auto" width="190" height="10" alt="" />
              <div className="md:text-lg text-sm text-balance">{step.text}</div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
export default OrderStepsComponent
