import TrainingDetailPage from '../../components/TrainingDetailPage';
import { GiftStrip } from '../../holiday/GiftPromo';

const heroIcon = (
  <svg className="w-8 h-8 text-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
  </svg>
);

export default function DiscoveryFlight() {
  return (
    <TrainingDetailPage
      title="Discovery Flight"
      subtitle="Introductory Experience — $279"
      heroDescription="Take your first step to become a pilot. A Discovery Flight puts you in the pilot's seat with a certified flight instructor by your side. No experience needed — just curiosity and a sense of adventure."
      heroIcon={heroIcon}
      overview={[
        'A Discovery Flight is the perfect first step for anyone curious about learning to fly. In just 30 minutes of flight time, you will experience the fundamentals of aviation from the left seat — the pilot\'s seat — with a certified flight instructor guiding you through every moment.',
        'You will perform a preflight walkaround of the aircraft, learn about the instruments and controls, taxi to the runway, and take off. Once in the air, your instructor will hand over the controls and let you fly. You will experience straight-and-level flight, gentle turns, and take in the view from above.',
        'Discovery Flights make an unforgettable gift for birthdays, holidays, graduations, or anyone who has ever dreamed of flying. Many of our students started their aviation journey right here.',
      ]}
      requirements={[
        'No prior aviation experience required',
        'No medical certificate needed for the Discovery Flight',
        'No age restriction (minors must have parental consent)',
        'Wear comfortable clothing and closed-toe shoes',
        'Bring a valid photo ID',
        'Sunglasses recommended (aviator style optional)',
      ]}
      curriculum={[
        {
          title: 'Pre-Flight Briefing',
          items: [
            'Welcome and introduction to the aircraft',
            'Walk-around inspection — learn what pilots check before every flight',
            'Overview of the flight instruments and controls',
            'Basic safety briefing and what to expect',
            'Q&A with your instructor — ask anything',
          ],
        },
        {
          title: 'Takeoff & Departure',
          items: [
            'Taxi to the runway with instructor guidance',
            'Experience the takeoff roll and initial climb',
            'Learn how the flight controls work: yoke, rudder pedals, throttle',
            'Observe radio communications with air traffic control',
          ],
        },
        {
          title: 'You Fly the Aircraft',
          items: [
            'Take the controls under instructor supervision',
            'Practice straight-and-level flight',
            'Make gentle turns and feel the aircraft respond',
            'Enjoy the aerial views of the local area',
            'Experience what it feels like to be a pilot',
          ],
        },
        {
          title: 'Landing & Debrief',
          items: [
            'Observe the approach and landing (instructor handles this)',
            'Taxi back and secure the aircraft',
            'Post-flight debrief: discuss your experience and next steps',
            'Learn about training programs if you want to continue',
            'Receive a photo opportunity with the aircraft',
          ],
        },
      ]}
      timeline={{
        duration: 'Approximately 1 hour total (30 minutes of flight time)',
        frequency: 'Single session — book anytime',
        details: 'Plan for about one hour total, including the pre-flight briefing, 30 minutes of flight time, and a post-flight debrief. Arrive 15 minutes early. Weather permitting, flights operate seven days a week.',
      }}
      costNote="Discovery Flights are priced at $279. This includes the aircraft, fuel, instructor, and your 30 minutes of flight time. No hidden fees. Gift certificates are available — contact us to purchase one for someone special."
      hideCostQuote
      fleet={[
        {
          name: 'Cessna 172 Skyhawk',
          description: 'The world\'s most popular training aircraft. High-wing design offers excellent visibility, and its stable, forgiving nature makes it the ideal aircraft for your first flight.',
        },
        {
          name: 'Piper Warrior',
          description: 'A low-wing trainer with a welcoming cockpit. Smooth handling and responsive controls give you an authentic piloting experience.',
        },
      ]}
      faqs={[
        {
          q: 'Do I need any experience to take a Discovery Flight?',
          a: 'Absolutely not. Discovery Flights are designed for people with zero aviation experience. Your instructor will guide you through everything from start to finish.',
        },
        {
          q: 'Will I actually fly the aircraft?',
          a: 'Yes. After takeoff and once at a safe altitude, your instructor will let you take the controls. You will steer, make turns, and experience what it feels like to fly. Your instructor is always right there and can take over at any time.',
        },
        {
          q: 'Is it safe?',
          a: 'Very safe. You will be with a certified flight instructor who is trained to handle every situation. The aircraft are meticulously maintained, and your instructor maintains full control authority at all times.',
        },
        {
          q: 'Can I bring a passenger?',
          a: 'Our Cessna 172 has a back seat, so one additional passenger can typically join for the ride. Contact us in advance to arrange this. Additional passengers do not take the controls.',
        },
        {
          q: 'Does the Discovery Flight count toward a pilot license?',
          a: 'Yes. The flight time from a Discovery Flight can be logged as dual instruction time and counts toward the flight hour requirements for a Private Pilot License, should you decide to continue training.',
        },
        {
          q: 'Can I purchase a Discovery Flight as a gift?',
          a: 'Absolutely. Discovery Flights make one of the most unique and memorable gifts. We offer gift certificates that can be redeemed at the recipient\'s convenience. Contact us to purchase.',
        },
        {
          q: 'What if the weather is bad on my scheduled day?',
          a: 'Safety comes first. If weather conditions are unsuitable for flying, we will reschedule your flight at no additional cost. We will contact you in advance if a cancellation looks likely.',
        },
        {
          q: 'What should I wear?',
          a: 'Comfortable, casual clothing and closed-toe shoes. Sunglasses are helpful. Avoid loose scarves or accessories that could interfere with flight controls.',
        },
      ]}
      ctaText="Ready for the experience of a lifetime? Book your Discovery Flight today — no experience needed."
      ctaLink="/experiences"
      seoPath="/training/discovery"
      topBanner={<GiftStrip className="mt-6" />}
    />
  );
}
