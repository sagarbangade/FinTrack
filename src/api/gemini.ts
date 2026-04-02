import { GoogleGenAI } from '@google/genai';

export const generateMonthlyInsight = async (apiKey: string, expensesData: any, incomeData: any) => {
  try {
    const ai = new GoogleGenAI({ apiKey });
    
    const prompt = `
      Analyze this month's financial data for an Indian user and provide 3-4 plain English sentences of insight.
      Keep it concise, friendly, and helpful. Use ₹ for currency.
      
      Expenses: ${JSON.stringify(expensesData)}
      Income: ${JSON.stringify(incomeData)}
      
      Example format: "You spent the most on Food — ₹8,400 which is 34% of total. Your weekend spending is 2x weekday. You're on track to save ₹6,000 this month."
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    return response.text;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Could not generate insights at this time. Please check your API key in Settings.";
  }
};
