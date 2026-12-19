import axios from "axios";
import { API_URL } from "../API_URL";

async function requestOtp(email, password) {
  try {
    const response = await axios.post(
      `${API_URL}/request-otp`,
      { email, password },
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    return response.data;
  } catch (error) {
    console.error(
      "Error requesting OTP",
      error?.response || error?.message || error
    );
    return error;
  }
}

async function verifyOtp(email, code) {
  try {
    const response = await axios.post(
      `${API_URL}/verify-otp`,
      {
        email,
        otp: code,
      },
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    return response.data;
  } catch (error) {
    console.error(
      "Error verifying code",
      error?.response || error?.message || error
    );
    return error;
  }
}

// Function to update the user's bio
async function updateBio(bio, token) {
  // Removed userId parameter from the function

  try {
    console.log("Sending data to server:", { bio }); // Log the data being sent to the server
    const response = await axios.put(
      `${API_URL}/set-bio`, // Removed userId from the payload
      { bio },
      {
        headers: {
          Authorization: `Bearer ${token}`, // Add token to headers
          "Content-Type": "application/json", // Ensure the content type is set correctly
        },
      }
    );
    return response.data;
  } catch (error) {
    console.error("Error updating bio:", error);
    console.error("Server response:", error.response?.data); // Log server response for more details
    return error;
  }
}

// Function to get the user's bio
async function getBio(token) {
  try {
    const response = await axios.get(`${API_URL}/get-bio`, {
      headers: {
        Authorization: `Bearer ${token}`, // Add token to headers for authentication
        "Content-Type": "application/json", // Ensure the content type is set correctly
      },
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching bio:", error);
    console.error("Server response:", error.response?.data); // Log server response for more details
    return error;
  }
}

// Function to update the user's artist type
async function updateArtistType(artistType, token) {
  // Removed userId parameter
  try {
    console.log("Sending data to server:", { artistType }); // Log the data being sent to the server
    const response = await axios.put(
      `${API_URL}/set-artist-type`, // Removed userId from the payload
      { artistType },
      {
        headers: {
          Authorization: `Bearer ${token}`, // Add token to headers
          "Content-Type": "application/json", // Ensure the content type is set correctly
        },
      }
    );

    console.log(response.data);
    return response.data;
  } catch (error) {
    console.error("Error updating artist type:", error);
    return error.response?.data || error;
  }
}

// Function to update the user's art types (art-lover)
async function updateArtType(artTypes, token) {
  try {
    const response = await axios.put(
      `${API_URL}/set-art-categories`,
      artTypes,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );
    console.log(response);
    return response.data;
  } catch (error) {
    console.error("Error updating art-lover art types: ", error);
    return error.response?.data || error;
  }
}

// Function to get the user's artist type
async function getArtistType(token) {
  try {
    const response = await axios.get(`${API_URL}/get-artist-type`, {
      headers: {
        Authorization: `Bearer ${token}`, // Add token to headers for authentication
        "Content-Type": "application/json", // Ensure the content type is set correctly
      },
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching artist type:", error);
    console.error("Server response:", error.response?.data); // Log server response for more details
    return error;
  }
}

// Existing API functions
async function getAllImages(token, page = 1, limit = 25, category = null) {
  try {
    // set up header w/ token & optional param in request
    const params = {
      page,
      limit,
      ...(category && { category: category.toLowerCase() }),
    };

    // Build headers - only include Authorization if token exists
    const headers = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await axios.get(`${API_URL}/all_images`, {
      headers,
      params,
    });

    return response.data;
  } catch (error) {
    // console.error('Error fetching images:', error.response);
    return error.response;
  }
}

async function uploadImage(data, token) {
  try {
    const response = await axios.post(`${API_URL}/image`, data, {
      headers: {
        Authorization: `Bearer ${token}`, // Add token to headers
        "Content-Type": "application/json", // Ensure the content type is set correctly
      },
    });
    return response.data;
  } catch (error) {
    console.log(error);
    return error.response;
  }
}

async function uploadProfilePicture(data, token) {
  try {
    const response = await axios.post(`${API_URL}/profile-picture`, data, {
      headers: {
        Authorization: `Bearer ${token}`, // Add token to headers
        "Content-Type": "application/json", // Ensure the content type is set correctly
      },
    });
    return response.data;
  } catch (error) {
    console.log(error);
    return error;
  }
}

const fetchProfilePicture = async (userId) => {
  try {
    const response = await fetch(`${API_URL}/profile-picture/${userId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Error fetching profile picture:", error);
    throw error;
  }
};

const updateProfilePicture = async (imageData, token) => {
  try {
    const response = await fetch(`${API_URL}/profile-picture`, {
      method: "PUT", // Use PUT method to update
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`, // Assuming you use a token for authentication
      },
      body: JSON.stringify(imageData),
    });

    if (!response.ok) {
      throw new Error("Failed to update profile picture");
    }

    return await response.json();
  } catch (error) {
    console.error("Error uploading profile picture:", error);
    throw error;
  }
};

const deleteProfilePicture = async (publicId) => {
  try {
    const response = await fetch(`${API_URL}/delete-profile-picture`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ public_id: publicId }),
    });

    const result = await response.json();
    console.log("Delete result:", result);

    // Check if the backend returned a success message or that the file was not found
    if (result.success || result.message === "File not found") {
      return {
        success: true,
        message: result.message || "Profile picture deleted successfully",
      };
    } else {
      console.warn("No existing profile picture found.");
      return {
        success: true,
        message: "No profile picture found for deletion",
      };
    }
  } catch (error) {
    console.error("Error deleting image:", error);
    return { success: false, error: "Failed to delete image" };
  }
};

// Delete one of *my* images
async function deleteImage(imageId, token) {
  try {
    const { data } = await axios.delete(`${API_URL}/image/${encodeURIComponent(imageId)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return { success: true, ...data };
  } catch (error) {
    const err = error?.response?.data || { error: error.message };
    return { success: false, ...err };
  }
}


async function getAllProfilePictures(token) {
  try {
    console.log("Fetching all profile pictures from API...", API_URL);

    // Build headers - only include Authorization if token exists
    const headers = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await axios.get(`${API_URL}/all-profile-pictures`, {
      headers,
    });

    return response.data.users; // Adjusted to return the full user data including bio and artistType
  } catch (error) {
    console.error("Error fetching profile pictures:", error);
    return error;
  }
}

const getUserProfile = async (token) => {
  try {
    const response = await axios.get(`${API_URL}/get-profile`, {
      headers: {
        Authorization: `Bearer ${token}`, // Add token if authentication is needed
      },
    });
    return response.data; // Return the user profile data
  } catch (error) {
    console.error("Error fetching user profile:", error);
    throw error;
  }
};

async function getUserImages(token, stage) {
  try {
    const response = await axios.get(`${API_URL}/images`, {
      headers: { Authorization: `Bearer ${token}` },
      params: stage ? { stage } : undefined,
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching user's images:", error);
    return error?.response?.data || error;
  }
}


// Function to increment views for a specific user by ID
async function incrementViews(userId, token) {
  try {
    const response = await axios.post(
      `${API_URL}/profile/${userId}/unique-views`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return response.data;
  } catch (error) {
    console.error("Error incrementing profile views:", error);
    return error.response;
  }
}

// Function to update accountType for a specific user by ID
async function updateAccountType(accountType, token) {
  try {
    const response = await axios.post(
      `${API_URL}/accountType`,
      {
        accountType,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    return response.data;
  } catch (error) {
    console.error("Error updating account type:", error);
    return error.response?.data || error;
  }
}

// Function to increment views for a specific image by ID
async function incrementImageViews(imageId, token) {
  const url = `${API_URL}/image/${imageId}/unique-views`;
  try {
    const response = await axios.post(
      url,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      `Error incrementing image views [${error?.response?.status ?? "network"}] → ${url}`,
      error?.response?.data ?? error?.message
    );
    return error.response;
  }
}

// Function to get the view count for a specific image by ID
async function getImageViews(imageId, token) {
  try {
    const response = await axios.get(`${API_URL}/get-image-views/${imageId}`, {
      headers: {
        Authorization: `Bearer ${token}`, // Add token to headers for authentication
        "Content-Type": "application/json",
      },
    });
    return response.data; // Return the image views data
  } catch (error) {
    console.error("Error fetching image views:", error);
    return error.response;
  }
}

async function createOrder(orderData, token) {
  // EXPECTS: { imageId, artName, artistName, price, imageLink, deliveryDetails }
  // NOTE: price is CENTS (base item price). Server seeds baseAmount/shippingAmount/taxAmount/totalAmount.
  try {
    const response = await axios.post(`${API_URL}/order`, orderData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });
    return response.data;
  } catch (error) {
    console.error("Error creating order:", error.response?.data || error);
    throw error;
  }
}

// --- Stripe: create Payment Intent (server recomputes & saves tax) ---
async function createPaymentIntent({ orderId, platformFeeCents = 0 }, token) {
  if (!orderId) throw new Error("createPaymentIntent: missing orderId");

  const body = {
    orderId: String(orderId),
    platformFee: Math.max(0, Math.round(Number(platformFeeCents || 0))),
  };

  try {
    const res = await axios.post(`${API_URL}/create-payment-intent`, body, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });
    // { clientSecret, total, tax, sellerShare, platformFee, orderId }
    return res.data;
  } catch (error) {
    const msg = error?.response?.data?.error || error?.message || "Failed to create payment intent";
    console.error("createPaymentIntent error:", error?.response?.data || error);
    throw new Error(msg);
  }
}


async function confirmPayment(paymentIntentId, token) {
  try {
    const response = await axios.post(
      `${API_URL}/confirm-payment`,
      { paymentIntentId },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );
    return response.data; // Contains confirmation result
  } catch (error) {
    console.error("Error confirming payment:", error.response?.data || error);
    throw error;
  }
}
async function getPaymentStatus(paymentIntentId, token) {
  try {
    const response = await axios.get(
      `${API_URL}/payment-status/${paymentIntentId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return response.data; // Contains the PaymentIntent status
  } catch (error) {
    console.error(
      "Error fetching payment status:",
      error.response?.data || error
    );
    throw error;
  }
}

// Function to delete a user's account
async function deleteAccount(token) {
  try {
    const response = await axios.delete(`${API_URL}/delete-account`, {
      headers: {
        Authorization: `Bearer ${token}`, // Add token to headers for authentication
      },
    });
    return response.data; // Return the response from the server
  } catch (error) {
    console.error("Error deleting account:", error.response?.data || error);
    return error.response?.data || error;
  }
}

// Function to update user profile fields (name, email, password)
async function updateUserProfile(updatedData, token) {
  try {
    const response = await axios.put(`${API_URL}/update-profile`, updatedData, {
      headers: {
        Authorization: `Bearer ${token}`, // Add token for authentication
        "Content-Type": "application/json",
      },
    });

    return response.data; // Return success message and updated user info
  } catch (error) {
    console.error("Error updating profile:", error.response?.data || error);
    return error.response?.data || error;
  }
}

// Function to fetch the current bid for an image
async function getCurrentBid(imageId, token) {
  try {
    const response = await axios.get(`${API_URL}/current-bid/${imageId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching current bid:", error);
    return error.response?.data || error;
  }
}

// Function to place a bid on an image
async function placeBid(imageId, bidAmount, token) {
  try {
    const response = await axios.post(
      `${API_URL}/place-bid/${imageId}`,
      { bidAmount },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return response.data;
  } catch (error) {
    console.error("Error placing bid:", error);
    return error.response?.data || error;
  }
}

// Function to fetch likes data
async function fetchLikeData(imageId, token) {
  try {
    const response = await axios.get(`${API_URL}/image/${imageId}/likes`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching like data:", error);
    return { likesCount: 0, hasLiked: false };
  }
}

// Function to toggle like/unlike
async function toggleLike(imageId, token) {
  try {
    const response = await axios.post(
      `${API_URL}/image/${imageId}/like`,
      {},
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return response.data;
  } catch (error) {
    console.error("Error liking/unliking image:", error);
    return { likesCount: 0, hasLiked: false };
  }
}

// Function to update image stage (for approving/rejecting images)
async function updateImageStage(imageId, stage, token) {
  try {
    const response = await axios.patch(
      `${API_URL}/image/${imageId}/review`,
      { stage },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    return response.data;
  } catch (error) {
    console.error("Error updating image stage:", error);
    return error.response?.data || error;
  }
}

async function fetchUserProfilePicture(userId, token) {
  console.log(`Fetching profile picture for userId: ${userId}`);
  try {
    const response = await axios.get(`${API_URL}/profile-picture/${userId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    console.log("Profile picture response:", response.data);

    return response.data.profilePictureLink || null;
  } catch (error) {
    console.error(
      "Error fetching user profile picture:",
      error.response?.data || error
    );
    return null; // Return null if there's an error
  }
}

async function fetchLikedImages(token) {
  try {
    const response = await axios.get(`${API_URL}/image/liked-images`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    return {
      success: response.data.success,
      images: response.data.images || [],
    };
  } catch (err) {
    console.error("Error fetching liked images:", err.response?.data || err);
    return { success: false, images: [] };
  }
}

// Get another user's profile by ID
async function getUserProfileById(userId) {
  try {
    const response = await axios.get(`${API_URL}/profile/${userId}`);
    return response.data;
  } catch (error) {
    console.error("Error fetching profile by ID:", error);
    return null;
  }
}

// Add this to your API file (e.g., API.js)
async function updateUserPassword(passwordData, token) {
  try {
    const response = await axios.patch(
      `${API_URL}/update-password`,
      passwordData,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );
    return response.data;
  } catch (error) {
    console.error("Error updating password:", error.response?.data || error);
    return error.response?.data || error;
  }
}

// Function to update tracking number for an order (optionally pass carrier)
async function updateTrackingNumber(orderId, trackingNumber, token, carrier, { forceMock } = {}) {
  try {
    const response = await axios.patch(
      `${API_URL}/order/${orderId}/tracking`,
      {
        trackingNumber: String(trackingNumber || "").trim().toUpperCase(),
        ...(carrier ? { carrier: String(carrier).toLowerCase() } : {}),
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        // 👇 add this while testing mock UPS numbers
        params: forceMock ? { forceMock: 1 } : undefined,
      }
    );
    return response.data;
  } catch (error) {
    const msg =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      error?.message ||
      "Failed to update tracking number";
    console.error("Error updating tracking number:", msg);
    throw new Error(msg);
  }
}

async function getOrderDetails(orderId, token) {
  try {
    const res = await axios.get(`${API_URL}/orderDetails/${orderId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.data; // { success, data: order }
  } catch (error) {
    const msg = error?.response?.data?.error || error?.message || "Failed to fetch order";
    throw new Error(msg);
  }
}

// Function to fetch orders for the logged-in user
async function getMyOrders(token, page = 1, limit = 10) {
  try {
    const res = await axios.get(`${API_URL}/my-orders`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { page, limit },
    });

    // Backend already returns: { success, data: [...], pagination: {...} }
    return res.data;
  } catch (error) {
    console.error(
      "Error fetching user orders:",
      error?.response?.data || error?.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to fetch user orders"
    );
  }
}

// Function to fetch seller orders (orders where current user is the seller)
async function getMySales(token, page = 1, limit = 10, status /* optional */) {
  try {
    const res = await axios.get(`${API_URL}/my-sales`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { page, limit, ...(status ? { status } : {}) },
    });
    return res.data;
  } catch (error) {
    console.error(
      "Error fetching user sales:",
      error?.response?.data || error?.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to fetch user sales"
    );
  }
}


// ========= Notifications =========

// List notifications (cursor = ISO string for "after")
async function getNotifications(token, { limit = 20, after } = {}) {
  console.log("🚀 API.js getNotifications called with:", { token: token ? "Present" : "Missing", limit, after });
  try {
    const url = `${API_URL}/notifications`;
    console.log("🚀 Making request to:", url);
    const res = await axios.get(url, {
      headers: { Authorization: `Bearer ${token}` },
      params: { limit, ...(after ? { after } : {}) },
    });
    console.log("🚀 Notifications API response:", res.data);
    return res.data; // { success, data: [ ...notifications ] }
  } catch (error) {
    const msg = error?.response?.data?.error || error?.message || "Failed to fetch notifications";
    console.error("🚀 Error fetching notifications:", msg);
    throw new Error(msg);
  }
}

// Get unread count
async function getUnreadNotificationsCount(token) {
  console.log("🚀 API.js getUnreadNotificationsCount called with token:", token ? "Present" : "Missing");
  try {
    const url = `${API_URL}/notifications/unread-count`;
    console.log("🚀 Making request to:", url);
    const res = await axios.get(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    console.log("🚀 Unread count API response:", res.data);
    return res.data; // { success: true, data: { count } }
  } catch (error) {
    const msg = error?.response?.data?.error || error?.message || "Failed to fetch unread count";
    console.error("🚀 Error fetching unread count:", msg);
    throw new Error(msg);
  }
}

// Mark ONE notification as read
async function markNotificationRead(notificationId, token) {
  try {
    const res = await axios.patch(
      `${API_URL}/notifications/${notificationId}/read`,
      {},
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return res.data; // { success: true }
  } catch (error) {
    const msg = error?.response?.data?.error || error?.message || "Failed to mark notification read";
    console.error("Error marking notification read:", msg);
    throw new Error(msg);
  }
}

// Mark ALL notifications as read
async function markAllNotificationsRead(token) {
  try {
    const res = await axios.patch(
      `${API_URL}/notifications/read-all`,
      {},
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return res.data; // { success: true }
  } catch (error) {
    const msg = error?.response?.data?.error || error?.message || "Failed to mark all notifications read";
    console.error("Error marking all notifications read:", msg);
    throw new Error(msg);
  }
}

async function upsPing(token) {
  const res = await axios.get(`${API_URL}/ups/ping`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data; // { ok, tokenPreview, env }
}

async function fedexPing(token) {
  const res = await axios.get(`${API_URL}/fedex/ping`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data; // { ok, tokenPreview, env }
}

// --- Stripe account onboarding ---
async function createStripeAccount({ userId, userName, userEmail }, token) {
  const res = await axios.post(
    `${API_URL}/create-stripe-account`,
    { userId, userName, userEmail },
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return res.data; // { success, data: accountLink, user, message }
}

async function checkStripeStatus(token) {
  const res = await axios.post(
    `${API_URL}/check-stripe-status`,
    {},
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return res.data; // { success, data: {...status...} }
}

// Fetch the public gallery (approved + sold artwork) for any user by ID.
// No auth required — guests and profile visitors can view an artist's portfolio.
async function getPublicUserImages(userId) {
  try {
    const res = await axios.get(`${API_URL}/profile/${userId}/images`);
    return res.data; // { success, images: [...] }
  } catch (error) {
    console.error("getPublicUserImages error:", error?.response?.data || error);
    return { success: false, images: [] };
  }
}

// Fetch seller's available and pending balance.
// Expected response: { success, available: number, pending: number, currency: string }
// Values are in dollars (e.g. 12.50 = $12.50).
// Returns a zero-balance fallback when the backend endpoint is not yet available.
async function getSellerBalance(token) {
  try {
    const res = await axios.get(`${API_URL}/seller/balance`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.data;
  } catch (error) {
    return { success: false, available: 0, pending: 0, currency: "usd" };
  }
}

async function updateShippingZip(zipcode, token) {
  try {
    const res = await axios.put(
      `${API_URL}/set-zipcode`,
      { zipcode },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );
    return res.data; // { success, message, zipcode }
  } catch (error) {
    console.error("Error updating ZIP:", error?.response?.data || error);
    return error?.response?.data || { success: false, error: 'Failed to update ZIP' };
  }
}

// Quote UPS label cost (server calls UPS Rating)
async function getUpsRates({ artistUserId, shipFromZip, shipTo, parcel, serviceCodes }, token) {
  try {
    const res = await axios.post(
      `${API_URL}/shipping/ups-rates`,
      { artistUserId, shipFromZip, shipTo, parcel, serviceCodes },
      {
        headers: {
          Authorization: `Bearer ${token}`,   // keep auth consistent with your API
          "Content-Type": "application/json",
        },
      }
    );
    return res.data; // { success, rates, picks }
  } catch (error) {
    const msg =
      error?.response?.data?.error ||
      error?.response?.data?.message ||
      error?.message ||
      "Failed to fetch UPS rates";
    console.error("UPS rates error:", msg, error?.response?.data);
    return { success: false, error: msg };
  }
}

// Quote shipping for an order (server looks up seller ZIP + delivery ZIP and calls UPS)
async function getOrderShippingQuote(orderId, token) {
  try {
    const res = await axios.get(`${API_URL}/order/${orderId}/shipping-quote`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return res.data; // { success, pick, rates, parcelDefaultsUsed }
  } catch (error) {
    const msg = error?.response?.data?.error || error.message || "Failed to get shipping quote";
    console.error("getOrderShippingQuote:", msg);
    return { success: false, error: msg };
  }
}

// --- TAX: preview (Stripe Tax Calculations) ---
async function previewTax(input, token) {
  try {
    const body = typeof input === "string" ? { orderId: input } : input;
    const res = await axios.post(`${API_URL}/tax/preview`, body, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });
    // { ok, currency, breakdown: { subtotal, shipping, tax, total }, item_tax_breakdown, shipping_tax_breakdown }
    return res.data;
  } catch (error) {
    const msg =
      error?.response?.data?.error ||
      error?.response?.data?.message ||
      error?.message ||
      "Failed to preview tax";
    console.error("previewTax error:", msg, error?.response?.data);
    return { ok: false, error: msg };
  }
}

// --- TAX: calculate on the server (expects { base, shipping, address }) ---

async function calculateTax({ baseCents, shippingCents = 0, address, orderId }, token) {
  try {
    const payload = {
      currency: "usd",
      base: Math.round(Number(baseCents || 0)),
      shipping: Math.round(Number(shippingCents || 0)),
      address,              // { line1, city, state, postal_code, country }
      ...(orderId ? { orderId } : {}),
    };

    const res = await axios.post(`${API_URL}/calculate-tax`, payload, {
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    });
    return res.data; // { ok, currency, base, shipping, tax, total }
  } catch (error) {
    const base = Math.round(Number(baseCents || 0));
    const shipping = Math.round(Number(shippingCents || 0));
    return { ok: true, currency: "usd", base, shipping, tax: 0, total: base + shipping, note: "client_fallback" };
  }
}


async function finalizePayment({ paymentIntentId, orderId }, token) {
  try {
    const res = await axios.post(
      `${API_URL}/finalize-payment`,
      { paymentIntentId, orderId },
      { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } }
    );
    return res.data; // { success, data: { orderId } }
  } catch (error) {
    const msg = error?.response?.data?.error || error.message || "Failed to finalize payment";
    throw new Error(msg);
  }
}

async function setOrderAmounts(orderId, { baseCents, shippingCents, taxCents }, token) {
  try {
    const payload = {};
    if (Number.isFinite(baseCents)) payload.baseAmount = Math.max(0, Math.round(Number(baseCents)));
    if (Number.isFinite(shippingCents)) payload.shippingAmount = Math.max(0, Math.round(Number(shippingCents)));
    if (Number.isFinite(taxCents)) payload.taxAmount = Math.max(0, Math.round(Number(taxCents)));

    const res = await axios.put(`${API_URL}/order/${orderId}`, payload, {
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    });
    return res.data; // { success, data: updatedOrder }
  } catch (error) {
    const msg = error?.response?.data?.error || error?.message || "Failed to update order amounts";
    console.error("setOrderAmounts error:", error?.response?.data || error);
    throw new Error(msg);
  }
}

// ========= Public Domain Art =========

async function getPublicDomainFeatured() {
  try {
    const res = await axios.get(`${API_URL}/public-art/featured`);
    return res.data; // { success, data: [...artworks] }
  } catch (error) {
    console.error("getPublicDomainFeatured error:", error?.message);
    return { success: false, data: [] };
  }
}

async function searchPublicDomainArt(query, source = "all", limit = 20) {
  try {
    const res = await axios.get(`${API_URL}/public-art/search`, {
      params: { q: query, source, limit },
    });
    return res.data; // { success, data: [...artworks], count }
  } catch (error) {
    console.error("searchPublicDomainArt error:", error?.message);
    return { success: false, data: [] };
  }
}

async function resetPassword(email, otp, newPassword) {
  try {
    const response = await axios.post(
      `${API_URL}/reset-password`,
      { email, otp, newPassword },
      { headers: { "Content-Type": "application/json" } }
    );
    return response.data; // { success, message }
  } catch (error) {
    console.error("resetPassword error:", error?.response?.data || error?.message);
    return { success: false, error: error?.response?.data?.error || "An error occurred. Please try again." };
  }
}

async function forgotPassword(email) {
  try {
    const response = await axios.post(
      `${API_URL}/forgot-password`,
      { email },
      { headers: { "Content-Type": "application/json" } }
    );
    return response.data; // { success, message }
  } catch (error) {
    console.error("forgotPassword error:", error?.response?.data || error?.message);
    return { success: false, message: "An error occurred. Please try again." };
  }
}

// ========= Reports (Apple Guideline 1.2 compliance) =========

// Report an image
async function reportImage(imageId, reason, description, token) {
  try {
    const res = await axios.post(
      `${API_URL}/reports/image/${imageId}`,
      { reason, description },
      { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } }
    );
    return res.data; // { success, message, data: { reportId, status } }
  } catch (error) {
    const msg = error?.response?.data?.error || error?.message || "Failed to submit report";
    console.error("reportImage error:", msg);
    return { success: false, error: msg };
  }
}

// Report a user
async function reportUser(userId, reason, description, token) {
  try {
    const res = await axios.post(
      `${API_URL}/reports/user/${userId}`,
      { reason, description },
      { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } }
    );
    return res.data; // { success, message, data: { reportId, status } }
  } catch (error) {
    const msg = error?.response?.data?.error || error?.message || "Failed to submit report";
    console.error("reportUser error:", msg);
    return { success: false, error: msg };
  }
}

// Get list of report reasons
async function getReportReasons() {
  try {
    const res = await axios.get(`${API_URL}/reports/reasons`);
    return res.data; // { success, data: [{ key, value, label }] }
  } catch (error) {
    console.error("getReportReasons error:", error);
    return { success: false, data: [] };
  }
}

// Get user's submitted reports
async function getMyReports(token, page = 1, limit = 20) {
  try {
    const res = await axios.get(`${API_URL}/reports/my-reports`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { page, limit },
    });
    return res.data; // { success, data: { reports, pagination } }
  } catch (error) {
    console.error("getMyReports error:", error);
    return { success: false, data: { reports: [], pagination: {} } };
  }
}

// ========= Blocks (Apple Guideline 1.2 compliance) =========

// Block a user
async function blockUser(userId, reason, token) {
  try {
    const res = await axios.post(
      `${API_URL}/blocks/${userId}`,
      { reason },
      { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } }
    );
    return res.data; // { success, message, data: { blockId, blockedUserId } }
  } catch (error) {
    const msg = error?.response?.data?.error || error?.message || "Failed to block user";
    console.error("blockUser error:", msg);
    return { success: false, error: msg };
  }
}

// Unblock a user
async function unblockUser(userId, token) {
  try {
    const res = await axios.delete(`${API_URL}/blocks/${userId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.data; // { success, message, data: { unblockedUserId } }
  } catch (error) {
    const msg = error?.response?.data?.error || error?.message || "Failed to unblock user";
    console.error("unblockUser error:", msg);
    return { success: false, error: msg };
  }
}

// Get blocked users list
async function getBlockedUsers(token, page = 1, limit = 50) {
  try {
    const res = await axios.get(`${API_URL}/blocks`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { page, limit },
    });
    return res.data; // { success, data: { blockedUsers, pagination } }
  } catch (error) {
    console.error("getBlockedUsers error:", error);
    return { success: false, data: { blockedUsers: [], pagination: {} } };
  }
}

// Check if a user is blocked
async function checkBlockStatus(userId, token) {
  try {
    const res = await axios.get(`${API_URL}/blocks/check/${userId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.data; // { success, data: { isBlocked, isBlockedBy, anyBlock } }
  } catch (error) {
    console.error("checkBlockStatus error:", error);
    return { success: false, data: { isBlocked: false, isBlockedBy: false, anyBlock: false } };
  }
}

// Get blocked user IDs (for feed filtering)
async function getBlockedUserIds(token) {
  try {
    const res = await axios.get(`${API_URL}/blocks/ids`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.data; // { success, data: [userIds] }
  } catch (error) {
    console.error("getBlockedUserIds error:", error);
    return { success: false, data: [] };
  }
}

// ---- "Set Up Your Profile" onboarding ----
// Both resolve to the server's JSON ({ success, ... }) instead of throwing.
async function checkUsernameAvailable(username, token) {
  try {
    const res = await axios.get(`${API_URL}/username-available`, {
      params: { username },
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.data; // { success, available, error? }
  } catch (error) {
    return { success: false, available: false, error: error?.response?.data?.error };
  }
}

async function completeProfileSetup(username, token) {
  try {
    const res = await axios.post(
      `${API_URL}/profile-setup`,
      { username },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return res.data; // { success, user }
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.error || "Couldn't save your profile. Please try again.",
    };
  }
}

export {
  requestOtp,
  verifyOtp,
  forgotPassword,
  resetPassword,
  getAllImages,
  uploadImage,
  uploadProfilePicture,
  fetchProfilePicture,
  updateProfilePicture,
  deleteProfilePicture,
  deleteImage,
  getAllProfilePictures,
  updateBio,
  updateArtistType,
  updateArtType,
  getBio,
  getArtistType,
  getUserProfile,
  getUserImages,
  incrementViews,
  updateAccountType,
  incrementImageViews,
  getImageViews,
  createOrder,
  createPaymentIntent,
  confirmPayment,
  getPaymentStatus,
  deleteAccount,
  updateUserProfile,
  getCurrentBid,
  placeBid,
  fetchLikeData,
  toggleLike,
  updateImageStage,
  fetchUserProfilePicture,
  fetchLikedImages,
  getUserProfileById,
  updateUserPassword,
  updateTrackingNumber,
  getOrderDetails,
  getMyOrders,
  getMySales,
  getNotifications,
  getUnreadNotificationsCount,
  markNotificationRead,
  markAllNotificationsRead,
  upsPing,
  fedexPing,
  createStripeAccount,
  checkStripeStatus,
  getSellerBalance,
  getPublicUserImages,
  updateShippingZip,
  checkUsernameAvailable,
  completeProfileSetup,
  getUpsRates,
  getOrderShippingQuote,
  previewTax,
  calculateTax,
  finalizePayment,
  setOrderAmounts,
  // Public Domain Art
  getPublicDomainFeatured,
  searchPublicDomainArt,
  // Reports (Apple Guideline 1.2)
  reportImage,
  reportUser,
  getReportReasons,
  getMyReports,
  // Blocks (Apple Guideline 1.2)
  blockUser,
  unblockUser,
  getBlockedUsers,
  checkBlockStatus,
  getBlockedUserIds,
};
