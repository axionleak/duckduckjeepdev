// Duck Duck Jeep - Terms of Use
// Based on Telegram's Terms of Service for Mini Apps

import { ArrowLeft } from 'lucide-react';

interface TermsOfUseProps {
  onBack: () => void;
}

export function TermsOfUse({ onBack }: TermsOfUseProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-600 to-blue-900 pb-24 overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 bg-blue-600/95 backdrop-blur-sm z-10 p-4 flex items-center gap-4">
        <button 
          onClick={onBack}
          className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
        >
          <ArrowLeft className="w-6 h-6 text-white" />
        </button>
        <h1 className="text-xl font-bold text-white">Terms of Use</h1>
      </div>

      <div className="p-4 text-white space-y-6">
        {/* Company Info */}
        <div className="bg-white/10 rounded-2xl p-4">
          <h2 className="text-lg font-bold mb-2">Duck Duck Jeep Mini App</h2>
          <p className="text-blue-200 text-sm">
            Operated by <strong>ZiaTechs LLC</strong>
          </p>
          <p className="text-blue-200 text-sm mt-1">
            Last Updated: December 5, 2025
          </p>
        </div>

        {/* Section 1 */}
        <section>
          <h2 className="text-lg font-bold text-yellow-400 mb-2">1. Acceptance of Terms</h2>
          <p className="text-blue-100 text-sm leading-relaxed">
            By using the Duck Duck Jeep Mini App ("App"), you agree that you have read in full, understood and accepted to be legally bound by the terms contained herein, in addition to{' '}
            <a href="https://telegram.org/tos" target="_blank" rel="noopener noreferrer" className="text-yellow-400 underline">Telegram's Terms of Service</a>,{' '}
            <a href="https://telegram.org/privacy" target="_blank" rel="noopener noreferrer" className="text-yellow-400 underline">Telegram's Privacy Policy</a>, and the{' '}
            <a href="https://telegram.org/tos/mini-apps" target="_blank" rel="noopener noreferrer" className="text-yellow-400 underline">Terms of Service for Mini Apps</a>.
          </p>
          <p className="text-blue-100 text-sm leading-relaxed mt-2">
            Your continued access to and use of the App shall constitute your acceptance of these Terms and all other terms that are incorporated herein, including any updates or modifications to them from time to time.
          </p>
        </section>

        {/* Section 2 */}
        <section>
          <h2 className="text-lg font-bold text-yellow-400 mb-2">2. Service Description</h2>
          <p className="text-blue-100 text-sm leading-relaxed">
            Duck Duck Jeep is a tap-to-earn game where users can earn virtual currency ("QUACK") by tapping, completing tasks, and participating in various game features. The App also supports duck conservation efforts, with 10% of all proceeds going to ducks in need.
          </p>
        </section>

        {/* Section 3 */}
        <section>
          <h2 className="text-lg font-bold text-yellow-400 mb-2">3. Payments and Transactions</h2>
          <p className="text-blue-100 text-sm leading-relaxed">
            ZiaTechs LLC does not process payments directly. Instead, payments are processed by third-party payment providers, including Telegram's payment platform using Telegram Stars.
          </p>
          <p className="text-blue-100 text-sm leading-relaxed mt-2">
            <strong>3.1 Payment Information:</strong> We do not store your credit card details. Such data is handled solely by third-party payment providers.
          </p>
          <p className="text-blue-100 text-sm leading-relaxed mt-2">
            <strong>3.2 Refunds:</strong> All purchases are generally nonrefundable. Any disputes must be resolved by contacting us directly at support@ziatechs.com.
          </p>
          <p className="text-blue-100 text-sm leading-relaxed mt-2">
            <strong>3.3 Taxes:</strong> You are responsible for all applicable taxes, data plans, internet fees, and other fees associated with your use of the App.
          </p>
        </section>

        {/* Section 4 */}
        <section>
          <h2 className="text-lg font-bold text-yellow-400 mb-2">4. Privacy and Data</h2>
          <p className="text-blue-100 text-sm leading-relaxed">
            <strong>4.1 Data We Collect:</strong> When you interact with the App, we may receive your IP address, Telegram user ID, public Telegram name, username, profile picture, language preferences, and premium subscription status.
          </p>
          <p className="text-blue-100 text-sm leading-relaxed mt-2">
            <strong>4.2 Data You Share:</strong> You may choose to provide additional data such as your TON wallet address to receive payouts. By providing this data, you consent to its storage and processing.
          </p>
          <p className="text-blue-100 text-sm leading-relaxed mt-2">
            <strong>4.3 Third Parties:</strong> We may share data with third-party services for analytics, payment processing, and service improvement. We are not liable for any mismanagement of data by third parties.
          </p>
        </section>

        {/* Section 5 */}
        <section>
          <h2 className="text-lg font-bold text-yellow-400 mb-2">5. Virtual Currency (QUACK)</h2>
          <p className="text-blue-100 text-sm leading-relaxed">
            QUACK is a virtual currency within the App with no real-world monetary value unless explicitly converted through approved mechanisms. ZiaTechs LLC reserves the right to modify, adjust, or reset virtual currency balances at any time.
          </p>
        </section>

        {/* Section 6 */}
        <section>
          <h2 className="text-lg font-bold text-yellow-400 mb-2">6. TON Racing & Betting</h2>
          <p className="text-blue-100 text-sm leading-relaxed">
            TON Racing allows users to bet TON cryptocurrency and compete in tap-to-race games. Winners receive TON payouts from the prize pool. All bets are final and cannot be reversed. 50% goes to the winner, 30% to duck conservation, and 20% to operations. ZiaTechs LLC is not liable for any technical issues that may affect race outcomes. Users must be of legal age to participate in betting activities in their jurisdiction.
          </p>
        </section>

        {/* Section 7 */}
        <section>
          <h2 className="text-lg font-bold text-yellow-400 mb-2">7. Conservation Fund</h2>
          <p className="text-blue-100 text-sm leading-relaxed">
            10% of all proceeds from purchases within the App are allocated to the Duck Conservation Fund. These funds are used to <strong>purchase land where ducks can live freely and never be hunted</strong>. ZiaTechs LLC will make reasonable efforts to acquire and maintain protected habitats for waterfowl conservation.
          </p>
          <p className="text-blue-100 text-sm leading-relaxed mt-2">
            <strong>Visitor Invitations:</strong> Users who make purchases within the App may be invited to visit our conservation land to see the ducks they helped protect. Invitations are at the sole discretion of ZiaTechs LLC and subject to availability.
          </p>
        </section>

        {/* Section 8 */}
        <section>
          <h2 className="text-lg font-bold text-yellow-400 mb-2">8. Disclaimers</h2>
          <p className="text-blue-100 text-sm leading-relaxed">
            To the maximum extent permitted under applicable law, the App is offered to you on an "as is" and "as available" basis. We disclaim any and all other warranties of any kind, whether express or implied, including warranties of merchantability, fitness for a particular purpose, or non-infringement.
          </p>
          <p className="text-blue-100 text-sm leading-relaxed mt-2">
            We shall not be liable for any damages or losses due to: service interruptions, technical errors, data loss, unauthorized access, or any other issues beyond our reasonable control.
          </p>
        </section>

        {/* Section 9 */}
        <section>
          <h2 className="text-lg font-bold text-yellow-400 mb-2">9. Indemnity</h2>
          <p className="text-blue-100 text-sm leading-relaxed">
            You accept and agree to grant ZiaTechs LLC and its subsidiaries, affiliates, officers, agents, contractors and employees absolute indemnity and to hold them harmless from and against any and all claims, actions, proceedings, demands, suits, expenses, costs and damages arising from your use of the App.
          </p>
        </section>

        {/* Section 10 */}
        <section>
          <h2 className="text-lg font-bold text-yellow-400 mb-2">10. Termination</h2>
          <p className="text-blue-100 text-sm leading-relaxed">
            Failure to comply with these Terms or Telegram's Terms of Service may result in a temporary or permanent ban from the App. In such instances, you may lose access to virtual currency and other benefits, and we will not compensate you for this loss.
          </p>
        </section>

        {/* Section 11 */}
        <section>
          <h2 className="text-lg font-bold text-yellow-400 mb-2">11. Changes to Terms</h2>
          <p className="text-blue-100 text-sm leading-relaxed">
            We may review and update these Terms from time to time. Any changes will become effective when we post the revised Terms within the App. Your continued use of the App after changes are posted constitutes acceptance of the updated Terms.
          </p>
        </section>

        {/* Section 12 */}
        <section>
          <h2 className="text-lg font-bold text-yellow-400 mb-2">12. Contact</h2>
          <p className="text-blue-100 text-sm leading-relaxed">
            For questions about these Terms or the App, please contact:
          </p>
          <div className="bg-white/10 rounded-xl p-3 mt-2">
            <p className="text-white font-bold">ZiaTechs LLC</p>
            <p className="text-blue-200 text-sm">Email: support@ziatechs.com</p>
          </div>
        </section>

        {/* Telegram Links */}
        <section className="bg-white/10 rounded-2xl p-4">
          <h2 className="text-lg font-bold text-yellow-400 mb-3">Related Telegram Terms</h2>
          <div className="space-y-2">
            <a 
              href="https://telegram.org/tos" 
              target="_blank" 
              rel="noopener noreferrer"
              className="block text-blue-200 hover:text-yellow-400 text-sm underline"
            >
              → Telegram Terms of Service
            </a>
            <a 
              href="https://telegram.org/privacy" 
              target="_blank" 
              rel="noopener noreferrer"
              className="block text-blue-200 hover:text-yellow-400 text-sm underline"
            >
              → Telegram Privacy Policy
            </a>
            <a 
              href="https://telegram.org/tos/mini-apps" 
              target="_blank" 
              rel="noopener noreferrer"
              className="block text-blue-200 hover:text-yellow-400 text-sm underline"
            >
              → Telegram Terms of Service for Mini Apps
            </a>
            <a 
              href="https://telegram.org/tos/stars" 
              target="_blank" 
              rel="noopener noreferrer"
              className="block text-blue-200 hover:text-yellow-400 text-sm underline"
            >
              → Telegram Terms of Service for Stars
            </a>
          </div>
        </section>

        {/* Bottom padding */}
        <div className="h-8"></div>
      </div>
    </div>
  );
}
