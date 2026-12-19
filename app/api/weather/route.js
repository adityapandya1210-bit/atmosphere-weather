import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const { city, prompt, weatherContext } = await request.json();

    // Handle Conversational AI Copilot requests with live weather context
    if (prompt) {
      const systemMessage = `You are Atmosphere Pro's core meteorological intelligence copilot. The user is currently viewing weather telemetry for ${weatherContext?.cityName || 'their location'}: ${weatherContext?.temp || ''}°C, ${weatherContext?.condition || ''}, Wind: ${weatherContext?.wind || ''}km/h, Humidity: ${weatherContext?.humidity || ''}%. Provide an accurate, highly professional, direct conversational answer based on these data conditions.`;

      const aiResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://vercel.com",
          "X-Title": "Atmosphere Pro App"
        },
        body: JSON.stringify({
          model: "google/gemini-3.5-flash-lite",
          messages: [
            { role: "system", content: systemMessage },
            { role: "user", content: prompt }
          ]
        })
      });
      const aiData = await aiResponse.json();
      const reply = aiData.choices?.[0]?.message?.content || "Conditions are stable. Let me know if you need specific travel advice.";
      return NextResponse.json({ reply });
    }

    if (!city) {
      return NextResponse.json({ error: 'City name is required' }, { status: 400 });
    }

    // 1. Geocoding lookup
    const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`);
    const geoData = await geoRes.json();

    if (!geoData.results || geoData.results.length === 0) {
      return NextResponse.json({ error: 'City not found in global registry.' }, { status: 404 });
    }

    const { latitude, longitude, name, country } = geoData.results[0];

    // 2. Fetch Weather & Air Quality Data simultaneously
    const [weatherRes, aqiRes] = await Promise.all([
      fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,pressure_msl,uv_index&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto`),
      fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=european_aqi,pm2_5,pm10`)
    ]);

    const weatherData = await weatherRes.json();
    const aqiData = await aqiRes.json();

    // 3. AI Weather Advisory Generation
    let aiInsights = "Atmospheric conditions remain stable.";
    try {
      const summaryPrompt = `Analyze this live weather report for ${name}:
      - Temp: ${weatherData.current.temperature_2m}°C, UV Index: ${weatherData.current.uv_index}
      - Wind: ${weatherData.current.wind_speed_10m} km/h, Rain Chance: ${weatherData.daily.precipitation_probability_max[0]}%
      Provide a punchy 2-sentence executive weather brief with practical advice.`;

      const aiResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://vercel.com",
          "X-Title": "Atmosphere Pro"
        },
        body: JSON.stringify({
          model: "google/gemini-3.5-flash-lite",
          messages: [{ role: "user", content: summaryPrompt }]
        })
      });
      const aiJson = await aiResponse.json();
      aiInsights = aiJson.choices?.[0]?.message?.content || aiInsights;
    } catch (err) {
      console.error("AI warning:", err);
    }

    return NextResponse.json({
      location: { name, country },
      current: weatherData.current,
      hourly: weatherData.hourly,
      daily: weatherData.daily,
      aqi: aqiData.current || { european_aqi: 25, pm2_5: 10, pm10: 15 },
      aiInsights
    });

  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json({ error: 'Failed to retrieve telemetry data.' }, { status: 500 });
  }
}