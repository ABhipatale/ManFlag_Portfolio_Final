/**
 * ManFlag Gym — Static Client-Side Form Handlers
 * No backend required; validates inputs and returns confirmation messages locally.
 */

const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export const submitContact = async (data) => {
  const errors = {};
  if (!data?.name?.trim()) errors.name = ["Please enter your full name."];
  if (!data?.email?.trim() || !validateEmail(data.email)) {
    errors.email = ["Please enter a valid email address."];
  }
  if (!data?.fitness_goal?.trim()) {
    errors.fitness_goal = ["Please enter your fitness goal."];
  }
  if (!data?.message?.trim()) errors.message = ["Please enter a message."];

  if (Object.keys(errors).length > 0) {
    throw { errors, message: "Please fix the errors below." };
  }

  return {
    data: {
      success: true,
      message: "Thank you! Your message has been received. We'll reach out shortly.",
    },
  };
};

export const submitBooking = async (data) => {
  const errors = {};
  if (!data?.name?.trim()) errors.name = ["Please enter your name."];
  if (!data?.email?.trim() || !validateEmail(data.email)) {
    errors.email = ["Please enter a valid email address."];
  }
  if (!data?.goal?.trim()) errors.goal = ["Please select a fitness goal."];
  if (!data?.preferred_date?.trim()) {
    errors.preferred_date = ["Please choose a preferred date."];
  }
  if (!data?.preferred_time?.trim()) {
    errors.preferred_time = ["Please choose a preferred time."];
  }

  if (Object.keys(errors).length > 0) {
    throw { errors, message: "Please fix the errors below." };
  }

  return {
    data: {
      success: true,
      message: "Your fitness consultation call is booked! We'll see you soon.",
    },
  };
};
