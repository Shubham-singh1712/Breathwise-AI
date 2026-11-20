import { AIChatMessage, AirQualityData, UserProfile } from '../types';

interface GenerateAIResponseParams {
  question: string;
  airQuality?: AirQualityData;
  profile?: UserProfile;
  conversationHistory?: Array<{ sender: 'user' | 'assistant'; text: string }>;
}

export async function generateAIResponse({
  question,
  airQuality,
  profile,
}: GenerateAIResponseParams): Promise<{
  text: string;
  reasoningSteps: string[];
  dataContextUsed: {
    location: string;
    aqi: number;
    dominantPollutant: string;
    profileContextApplied: string[];
  };
  suggestedFollowUps: string[];
}> {
  const apiKey = process.env.GEMINI_API_KEY;
  const currentAqi = airQuality?.aqi ?? 150;
  const location = airQuality?.locationName ?? 'Current Location';
  const dominantPollutant = airQuality?.dominantPollutant ?? 'PM2.5';
  const severity = airQuality?.severity ?? 'Unhealthy';

  const appliedProfileFactors: string[] = [];
  if (profile?.householdContext.hasRespiratoryCondition) appliedProfileFactors.push('Household Asthma / Respiratory condition');
  if (profile?.householdContext.hasInfantsOrChildren) appliedProfileFactors.push('Infants / Children present in home');
  if (profile?.householdContext.hasElderlyMembers) appliedProfileFactors.push('Elderly family members');
  if (profile?.commuteMethod) appliedProfileFactors.push(`Commute method: ${profile.commuteMethod.replace('_', ' ')}`);
  if (profile?.personalPreferences.hasHomeAirPurifier) appliedProfileFactors.push('Home HEPA purifier available');
  if (profile?.personalPreferences.canWorkFromHome) appliedProfileFactors.push('Remote work feasible');

  // Try real Gemini API if key is available in environment
  if (apiKey) {
    try {
      const prompt = `You are the Urban Air Quality and Winter Smog Assistant.
Current telemetry context:
- Location: ${location}
- US AQI: ${currentAqi} (${severity})
- Dominant Pollutant: ${dominantPollutant}
- Weather: ${airQuality?.weather?.temperatureC ?? 'N/A'}°C, Wind: ${airQuality?.weather?.windSpeedKmh ?? 'N/A'} km/h, Inversion Risk: ${airQuality?.weather?.inversionRisk ?? 'N/A'}
- User Profile: ${appliedProfileFactors.join(', ') || 'Standard profile'}

User Question: "${question}"

Respond directly and concisely to the user's question. Focus on practical, evidence-based harm reduction for severe winter smog.
Format your output as JSON with the following structure:
{
  "text": "Your direct, empathetic, and actionable answer prioritizing the user's exact question.",
  "reasoningSteps": [
    "Step 1: Description of atmospheric reading assessment",
    "Step 2: Description of vulnerability/profile evaluation",
    "Step 3: Justification for specific action suggested"
  ],
  "suggestedFollowUps": ["Follow up question 1", "Follow up question 2", "Follow up question 3"]
}`;

      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (content) {
          const parsed = JSON.parse(content);
          return {
            text: parsed.text,
            reasoningSteps: parsed.reasoningSteps || [],
            dataContextUsed: {
              location,
              aqi: currentAqi,
              dominantPollutant,
              profileContextApplied: appliedProfileFactors,
            },
            suggestedFollowUps: parsed.suggestedFollowUps || [],
          };
        }
      }
    } catch {
      // Fall through to deterministic heuristic expert reasoning
    }
  }

  // Deterministic, domain-grounded expert reasoning engine
  return generateDeterministicExpertResponse(question, airQuality, profile, appliedProfileFactors);
}

function generateDeterministicExpertResponse(
  question: string,
  airQuality: AirQualityData | undefined,
  profile: UserProfile | undefined,
  appliedProfileFactors: string[]
) {
  const q = question.toLowerCase();
  const aqi = airQuality?.aqi ?? 160;
  const severity = airQuality?.severity ?? 'Unhealthy';
  const location = airQuality?.locationName ?? 'Your Region';
  const dominantPollutant = airQuality?.dominantPollutant ?? 'PM2.5';
  const hasAsthma = profile?.householdContext.hasRespiratoryCondition ?? false;
  const hasKids = profile?.householdContext.hasInfantsOrChildren ?? false;
  const hasPurifier = profile?.personalPreferences.hasHomeAirPurifier ?? false;
  const canWfh = profile?.personalPreferences.canWorkFromHome ?? false;
  const commute = profile?.commuteMethod ?? 'car_solo';
  const inversionRisk = airQuality?.weather?.inversionRisk ?? 'Moderate';

  const scaleName =
    airQuality?.activeScale === 'in_cpcb'
      ? 'Indian CPCB NAQI'
      : airQuality?.activeScale === 'eu_eaqi'
      ? 'European AQI'
      : 'US EPA AQI';

  const reasoningSteps: string[] = [
    `Context Check: Assessed current atmospheric conditions in ${location}: ${scaleName} ${aqi} (${severity}) dominated by ${dominantPollutant}.`,
    `Inversion Metric: Evaluated boundary layer dispersion risk (${inversionRisk} risk; ${airQuality?.weather?.windSpeedKmh ?? 'calm'} km/h wind).`,
  ];

  if (appliedProfileFactors.length > 0) {
    reasoningSteps.push(`Vulnerability Cross-Check: Integrated user profile traits (${appliedProfileFactors.slice(0, 3).join(', ')}).`);
  }

  let text = '';
  let followUps: string[] = [];

  // Categorize query
  if (q.includes('jog') || q.includes('run') || q.includes('walk') || q.includes('exercise') || q.includes('outdoor')) {
    reasoningSteps.push('Health Impact Calculus: Aerobic exercise increases respiratory tidal volume up to 10-fold, pulling fine soot into the deepest pulmonary alveoli.');
    
    if (aqi > 150) {
      text = `At an AQI of **${aqi} (${severity})** in ${location}, you should **strictly avoid outdoor running, jogging, or brisk walking**. During vigorous exercise, deep oral inhalation bypasses nasal filtration, driving high concentrations of ${dominantPollutant} directly into your blood capillaries. ${
        hasAsthma ? '\n\n⚠️ **Critical profile alert**: Given your registered respiratory condition, outdoor exertion in this air can trigger acute bronchospasm within 20 minutes.' : ''
      }\n\n**Actionable Advice:**\n- Shift workouts indoors to a closed room with a running HEPA air purifier.\n- Focus on low-ventilation exercises such as yoga, core resistance, or light calisthenics.\n- If transit outside is necessary, do not walk at pace—wear an N95/FFP2 respirator with a sealed nose clip.`;
    } else if (aqi > 100) {
      text = `Outdoor exercise should be heavily curtailed (AQI is **${aqi} - ${severity}**). ${
        hasAsthma || hasKids ? 'Because your household includes sensitive individuals, outdoor activities should be relocated indoors today.' : 'Limit any outdoor exertion to 15-20 minutes, preferably during early afternoon when ground inversion relaxes.'
      }`;
    } else {
      text = `Current AQI in ${location} is **${aqi} (${severity})**. Outdoor exercise is generally safe. For optimal results, aim for midday hours when morning particulate stagnation has cleared.`;
    }

    followUps = [
      'What are safe indoor exercise alternatives during winter smog?',
      'How does an N95 mask fit properly for outdoor walking?',
      'When is the cleanest time of day to go outside?',
    ];
  } else if (q.includes('commute') || q.includes('car') || q.includes('metro') || q.includes('bus') || q.includes('bike') || q.includes('work')) {
    reasoningSteps.push(`Commute Optimization: Evaluated personal transit profile (${commute}) against roadside PM2.5/NO2 gradients.`);

    if (canWfh && aqi > 150) {
      text = `With the current AQI at **${aqi} (${severity})** and elevated ${dominantPollutant}, your most effective personal harm reduction is to **activate remote work today**.\n\n**Why this matters:**\n1. **Personal Exposure**: Vehicle cabins without hospital-grade HEPA filters pull in heavy nitrogen dioxide (NO2) and diesel particulate matter in stop-and-go traffic.\n2. **Community Emissions**: Skipping your solo vehicle commute prevents cold-start emissions, saving an estimated ~4.8 kg of CO2e and localized soot during this severe inversion episode.\n\nIf you must travel to the workplace, switch from open-window buses or two-wheelers to closed metro transit or carpool with recirculation HVAC turned ON.`;
    } else {
      text = `For your daily commute in ${location} (AQI **${aqi}**):\n- **If driving**: Set your vehicle HVAC to **internal recirculation mode** so you do not draw exhaust gases directly from the tailpipes ahead.\n- **If using public transit**: Underground metro is significantly cleaner than surface road congestion. Wear a sealed N95 respirator on platforms.\n- **Avoid cycling/walking**: High roadside particulate spikes along arterial roads will exceed 200 µg/m³.`;
    }

    followUps = [
      'How do I set my car AC to block outdoor pollution?',
      'What are the community emission savings of carpooling?',
      'Is taking the subway cleaner than the bus during smog?',
    ];
  } else if (q.includes('window') || q.includes('ventilat') || q.includes('air out') || q.includes('fresh air')) {
    reasoningSteps.push('Atmospheric Dispersion Curve: Checked diurnal surface inversion cycle to identify optimal airing window.');

    text = `**Winter Inversion Ventilation Protocol for ${location} (AQI ${aqi}):**\n\n- **Do NOT open windows in early morning (6:00 AM – 10:00 AM)** or late evening: Cold air pools near ground level, concentrating vehicle soot and heating smoke at windowsill height.\n- **Safest Micro-Ventilation Window**: If indoor CO2 feels stuffy, open windows for **only 10 to 15 minutes between 1:00 PM and 3:00 PM**, when solar radiation temporarily mixes and dilutes the shallow boundary layer.\n- **Immediate Post-Ventilation**: Seal all windows tightly and boost your ${hasPurifier ? 'HEPA air purifier' : 'air purifier'} to maximum speed for 30 minutes to capture particles that entered.`;

    followUps = [
      'How do I know if indoor CO2 is too high without opening windows?',
      'Where should I place my air purifier in the house?',
      'Can houseplants clean indoor smog?',
    ];
  } else if (q.includes('plant') || q.includes('indoor plants') || q.includes('snake plant') || q.includes('spider plant')) {
    reasoningSteps.push('Scientific Fact-Check: Contrast NASA sealed chamber study data against real-world volumetric air exchange rates.');

    text = `**The Science on Houseplants vs Winter Smog:**\n\nWhile houseplants are aesthetically uplifting and improve psychological comfort, **they do not clean severe outdoor particulate pollution (PM2.5 / PM10) from your home**.\n\n**Scientific Context:**\n- NASA\'s clean air study from 1989 used miniature, hermetically sealed test chambers with VOCs, not continuous particulate smog.\n- In an ordinary home with natural air infiltration, you would need roughly **10 to 100 plants per square meter** to replicate the particulate removal rate of a single modest mechanical HEPA filter!\n- In winter, overwatering plants can increase soil humidity and mold spore proliferation, triggering allergic respiratory symptoms.\n\n**Recommendation**: Enjoy plants for biophilic wellness, but rely on certified **H13/H14 HEPA mechanical filtration** for particulate safety.`;

    followUps = [
      'What type of air purifier filter is truly effective for PM2.5?',
      'How often should HEPA purifier filters be replaced?',
      'What household activities generate the most indoor pollution?',
    ];
  } else if (q.includes('kid') || q.includes('child') || q.includes('baby') || q.includes('infant') || q.includes('school') || q.includes('elderly')) {
    reasoningSteps.push('Pediatric/Geriatric Vulnerability Matrix: Children breathe 50% more air per pound of body weight than adults, and developing lungs have smaller airways.');

    text = `**Protecting Vulnerable Household Members (AQI ${aqi} - ${severity}):**\n\n${
      hasKids ? '👶 **Child Safety Priority**: Children breathe faster and their alveolar lung tissue is still actively developing. Exposure to PM2.5 during winter inversions is directly correlated with childhood bronchial hyperactivity.' : ''
    }\n\n**Key Protocols:**\n1. **Cancel Outdoor Recess & Play**: Keep children indoors in a filtered room. Do not allow outdoor sports while AQI exceeds 150.\n2. **Pediatric Mask Fit**: If transit is mandatory, ordinary adult masks do not seal on small faces. Use pediatric-certified N95/KN95 respirators with adjustable ear loops.\n3. **Nighttime Clean Air Zone**: Run a HEPA purifier in the children\'s bedroom on continuous whisper mode through the night. Keep bedroom doors closed.\n4. **Monitor Warning Signs**: Watch for persistent dry cough, wheezing, nighttime restlessness, or eye irritation.`;

    followUps = [
      'How do I create a clean-air sanctuary room at home?',
      'What should I look for in a child-sized pollution mask?',
      'Should schools close during severe winter smog episodes?',
    ];
  } else if (q.includes('mask') || q.includes('n95') || q.includes('cloth') || q.includes('surgical')) {
    reasoningSteps.push('Filtration Mechanics Review: Sub-micron PM2.5 requires electrostatic melt-blown polypropylene media, not woven textiles.');

    text = `**Mask Efficacy Breakdown for Severe Winter Smog (AQI ${aqi}):**\n\n- ❌ **Cloth Masks**: Only filter ~10% to 20% of PM2.5. The woven fabric weave is too coarse to stop sub-micron soot.\n- ⚠️ **Surgical / Procedure Masks**: Filter ~30% to 50% of particles, but suffer from heavy edge leakage around cheeks and nose.\n- ✅ **Certified N95 / FFP2 / KF94 Respirators**: Filter at least 94% to 99% of particulate matter down to 0.3 microns.\n\n**Proper Protocol**:\n1. Ensure a snug seal across the bridge of your nose using the metal pinch strip.\n2. Inhale sharply: the mask should collapse inward slightly if the seal is airtight.\n3. Facial hair (beards) prevents an airtight seal, dropping efficiency drastically.`;

    followUps = [
      'Can I reuse an N95 mask, and how many times?',
      'What is the difference between N95 and KN95?',
      'Do air pollution masks protect against toxic gases like NO2?',
    ];
  } else {
    // General context-aware overview
    reasoningSteps.push(`General Assessment: Synthesizing customized action guidelines for ${location} under ${severity} conditions.`);

    text = `In **${location}**, the current air quality index is **${aqi} (${severity})** with **${dominantPollutant}** as the primary health concern. Atmospheric inversion risk is rated **${inversionRisk}**.\n\n**Recommended 3-Point Action Plan for Today:**\n\n1. **Personal Exposure Control**: Keep physical exertion indoors. Keep home windows sealed, especially during morning traffic hours (7:00 AM – 10:00 AM).\n2. **Mobility & Transit**: If you commute, ${canWfh ? 'take advantage of remote work to eliminate roadway exposure' : 'avoid open vehicles and ensure car ventilation is on internal recirculation'}.\n3. **Indoor Sanctuary**: ${hasPurifier ? 'Keep your HEPA air cleaner running continuously in the main living and sleeping areas' : 'Consider setting up a dedicated clean-air room with sealed windows and a mechanical filter'}.\n\nHow can I help you adjust your specific daily routine or household setup today?`;

    followUps = [
      'Is it safe to go for a run today?',
      'What is the best way to ventilate my home during smog?',
      'How should I commute safely in this weather?',
    ];
  }

  return {
    text,
    reasoningSteps,
    dataContextUsed: {
      location,
      aqi,
      dominantPollutant,
      profileContextApplied: appliedProfileFactors,
    },
    suggestedFollowUps: followUps,
  };
}

