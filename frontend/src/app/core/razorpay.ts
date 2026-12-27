// Razorpay's payment window. Their script is loaded only when someone presses Pay.
export interface PaymentStart {
  keyId: string;
  razorpayOrderId: string;
  amount: number;
  secondsLeft: number;
}

export interface PaymentProof {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

interface Success {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

declare const Razorpay: new (options: object) => { open(): void };

function loadScript(): Promise<void> {
  if ('Razorpay' in window) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error('Razorpay did not load'));
    };
    document.head.appendChild(script);
  });
}

/** Resolves with the proof of payment, or null if the buyer closed the window. */
export async function openRazorpay(
  start: PaymentStart,
  description: string,
): Promise<PaymentProof | null> {
  await loadScript();
  return new Promise((resolve) => {
    // A failed attempt stays inside Razorpay's window, where the buyer can try again
    new Razorpay({
      key: start.keyId,
      order_id: start.razorpayOrderId,
      amount: start.amount,
      currency: 'INR',
      name: 'Boundary Wear',
      description,
      timeout: start.secondsLeft,
      handler: (r: Success) =>
        resolve({
          razorpayOrderId: r.razorpay_order_id,
          razorpayPaymentId: r.razorpay_payment_id,
          razorpaySignature: r.razorpay_signature,
        }),
      modal: { ondismiss: () => resolve(null) },
    }).open();
  });
}
