import { Metadata } from 'next';
import { headers } from 'next/headers';
import { getBrandingForHost } from '../../../utils/branding';
import { getPublicInvitationById } from '../../../utils/publicInvitation';
import {
  atmaFont,
  averiaFont,
  breeSerifFont,
  cookieFont,
  bethFont,
  bungeeFont,
  bungeeInlineFont,
  karlaFont,
  playfairDisplayFont,
  arefRuqaaFont,
} from '../../../utils/fonts';

type Props = {
  params: Promise<{ id: string }>
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const resolvedParams = await params;
    // Shared via React.cache with page.tsx — zero duplicate Supabase queries
    const invitation = await getPublicInvitationById(resolvedParams.id);

    if (!invitation) {
      const hostBranding = await getBrandingForHost((await headers()).get('host'));
      return {
        title: `Undangan Spesial ${hostBranding.brandName}`,
        description: `Undangan Spesial ${hostBranding.brandName}`,
        robots: { index: false, follow: false },
      };
    }

    const branding = invitation.branding;
    
    const childName = invitation.full_name || 'Tamu Undangan';
    const typeMap: Record<string, string> = {
      "Birthday": "Ulang Tahun",
      "Khitan": "Khitan",
      "Aqiqah": "Aqiqah",
      "Wedding": "Pernikahan"
    };
    const invType = typeMap[invitation.type] || invitation.type || "Spesial";
    
    // Determine title
    let title = `Undangan ${invType}: ${childName}`;
    if (invitation.type === "Wedding") {
      title = `The Wedding of ${childName}`;
    }
    
    // Determine description (event date)
    let description = 'Kami mengundang Bapak/Ibu/Saudara/i untuk hadir.';
    let eventDate = '';
    
    const rawDate = invitation.layout_config?.acara?.date || invitation.event_date;
    if (rawDate) {
      const d = new Date(rawDate);
      if (!isNaN(d.getTime())) {
        eventDate = d.toLocaleDateString('id-ID', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        });
      }
    }
    
    if (eventDate) {
      if (invitation.type === "Wedding") {
        description = `Tanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di acara pernikahan kami pada ${eventDate}.`;
      } else {
        description = `Acara: ${childName} pada ${eventDate}`;
      }
    }

    const siteUrl = branding.baseOrigin || process.env.NEXT_PUBLIC_SITE_URL || 'https://bintarti.store';

    // Short deterministic version tag so WhatsApp refreshes stale cached previews automatically whenever photo/title changes
    const photoSigSource = `${invitation.child_photo_url || ''}|${
      Array.isArray(invitation.gallery_images) ? invitation.gallery_images[0] || '' : ''
    }|${invitation.notes ? String(invitation.notes).slice(0, 180) : ''}|${title}|og3`;
    let hash = 0;
    for (let i = 0; i < photoSigSource.length; i++) {
      hash = ((hash << 5) - hash + photoSigSource.charCodeAt(i)) | 0;
    }
    const ogVersion = Math.abs(hash).toString(36).slice(0, 7);
    const ogImageUrl = `${siteUrl}/api/og?id=${encodeURIComponent(resolvedParams.id)}&v=${ogVersion}`;

    return {
      title,
      description,
      robots: { index: false, follow: false },
      openGraph: {
        title,
        description,
        url: `${siteUrl}/${resolvedParams.id}`,
        siteName: branding.brandName,
        images: [
          {
            url: ogImageUrl,
            width: 1200,
            height: 630,
            type: 'image/jpeg',
            alt: title,
          },
        ],
        type: 'website',
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: [ogImageUrl],
      }
    };
  } catch (error) {
    console.error('Error generating metadata:', error);
    return {
      title: 'Undangan Spesial Bintarti',
      description: 'Undangan Spesial Bintarti',
      robots: { index: false, follow: false },
    };
  }
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${atmaFont.variable} ${averiaFont.variable} ${breeSerifFont.variable} ${cookieFont.variable} ${bethFont.variable} ${bungeeFont.variable} ${bungeeInlineFont.variable} ${karlaFont.variable} ${playfairDisplayFont.variable} ${arefRuqaaFont.variable} contents`}>
      {children}
    </div>
  );
}
