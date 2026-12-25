import type { Metadata } from 'next';
import { LegalDocumentView } from '@/components/legal/legal-document-view';

export const metadata: Metadata = {
  title: 'Política de Privacidade — Koma',
  description:
    'Como o Koma protege as tuas credenciais, garante a privacidade absoluta do teu email e assegura a portabilidade e eliminação dos teus dados.',
};

export default function PrivacyPage() {
  return <LegalDocumentView kind="privacy" />;
}
