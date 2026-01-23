import { GoogleGenAI } from "@google/genai";
import { RESTAURANTS, DELIVERY_SLOTS } from '../constants';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const generateFoodAdvice = async (userQuery: string, cartContext: any[]): Promise<string> => {
  if (!process.env.API_KEY) {
    return "Vui lòng cấu hình API KEY để sử dụng trợ lý ảo.";
  }

  const menuContext = RESTAURANTS.map(r => 
    `${r.name} (ID: ${r.id}, Loại: ${r.category}): ${r.menu.map(m => m.name + ' - ' + m.price + 'đ').join(', ')}`
  ).join('\n');

  const slotContext = DELIVERY_SLOTS.map(s => 
    `Slot ${s.time} (${s.label}): ${s.currentUsers} người đã đặt, ship giảm còn ${s.discountedShipping}đ (Gốc ${s.baseShipping}đ)`
  ).join('\n');

  const prompt = `
    Bạn là một trợ lý am hiểu về ẩm thực cho ứng dụng "GomDon Food" (Gom đơn).
    Mục tiêu của ứng dụng là giúp người dùng ghép đơn để giảm tiền ship ở các khu vực xa.

    Dữ liệu nhà hàng hiện có:
    ${menuContext}

    Các khung giờ giao hàng (Slots) hiện có:
    ${slotContext}

    Giỏ hàng hiện tại của người dùng: ${JSON.stringify(cartContext)}

    Người dùng hỏi: "${userQuery}"

    Hãy trả lời ngắn gọn, thân thiện, mang phong cách sôi nổi. 
    Nếu người dùng hỏi nên ăn gì, hãy gợi ý từ menu trên.
    Nếu người dùng hỏi về tiền ship, hãy nhấn mạnh vào lợi ích của việc ghép đơn (Gom Đơn) ở các slot đông người.
    Đừng bịa ra món ăn không có trong danh sách.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text || "Xin lỗi, mình đang bị lag một chút. Bạn hỏi lại nha!";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Hiện tại mình không thể kết nối. Vui lòng thử lại sau.";
  }
};