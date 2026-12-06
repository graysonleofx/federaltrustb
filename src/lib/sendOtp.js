// export const sendOtp = async (userEmail, otp) => {
//   try {
//     const response = await fetch('https://resend-api-online-banking.vercel.app/api/send-otp', {
//       method: 'POST',
//       headers: {
//         'Content-Type': 'application/json',
//       },
//       body: JSON.stringify({
//         email: userEmail,
//         otp,
//       }),
//     });

//     if (!response.ok) {
//       throw new Error(`Error sending otp email: ${response.statusText}`);
//     }

//     const result = await response.json();
//     console.log('OTP email sent successfully:', result);

//     return result;
//   } catch (error) {
//     console.error('Error sending email:', error.message);
//     throw error; // Re-throw to handle upstream
//   }
// };


// export const sendOtp = async (email) => {
//   try {
//     const response = await fetch(
//       'https://resend-api-online-banking.vercel.app/api/send-otp',
//       {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ email }),
//       }
//     );

//     const data = await response.json();
//     console.log('sendOtp response:', data);

//     return data; // ✅ important to return data so caller can use it
//   } catch (error) {
//     console.error('Error sending OTP:', error);
//     throw error; // propagate error to caller if needed
//   }
// };




import emailjs from '@emailjs/browser';

const OTP_EXPIRY_MS = 5 * 60 * 1000;

const createOtp = () => {
  const values = new Uint32Array(1);
  window.crypto.getRandomValues(values);
  return (100000 + (values[0] % 900000)).toString();
};

export const sendOtp = async (userEmail) => {
  try {
    if (!userEmail) {
      return { success: false, message: 'Email address is required.' };
    }

    const otp = createOtp();
    const expiryTime = Date.now() + OTP_EXPIRY_MS;

    localStorage.setItem('pendingOtp', otp);
    localStorage.setItem('otpExpiry', expiryTime.toString());

    const result = await emailjs.send(
      import.meta.env.VITE_EMAILJS_SERVICE_ID,
      import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
      {
        to_email: userEmail,
        to_name: userEmail.split('@')[0],
        otp_code: otp,
        expiry_minutes: '5',
        brand_name: 'Federal Edge Finance',
        support_email: 'support@firstedgeapp.online',
        text_message: `Your Federal Edge Finance verification code is ${otp}. It expires in 5 minutes.`,
      },
      {
        publicKey: import.meta.env.VITE_EMAILJS_PUBLIC_KEY,
      }
    );

    return { success: true, message: 'OTP sent successfully', result };
  } catch (error) {
    console.error('Error sending OTP with EmailJS:', error);
    localStorage.removeItem('pendingOtp');
    localStorage.removeItem('otpExpiry');
    return { success: false, message: 'Failed to send OTP. Try again.' };
  }
};
