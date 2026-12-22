import React from 'react';
import { safeJsonLd } from '@/lib/utils/jsonLd';
import { GOOGLE_RATING_DISPLAY, GOOGLE_REVIEW_COUNT, GOOGLE_PROFILE_URL } from '@/data/googleReviews';

export function GlobalSchema() {
    const agentSchema = {
        "@context": "https://schema.org",
        "@type": ["RealEstateAgent", "LocalBusiness"],
        "@id": "https://www.vidahome.es/#agencia",
        "name": "VidaHome Inmobiliaria",
        "alternateName": "VidaHome Gandía",
        "description": "Inmobiliaria en Gandía especializada en compraventa y alquiler de propiedades en Grau, Playa de Gandía, La Safor y Costa Valenciana. Equipo APIVA con +25 años de experiencia.",
        "url": "https://www.vidahome.es",
        "logo": "https://www.vidahome.es/vidahome-logo.png",
        "image": "https://www.vidahome.es/vidahome-logo.png",
        "telephone": "+34659027512",
        "email": "info@vidahome.es",
        "address": {
            "@type": "PostalAddress",
            "streetAddress": "Carrer Joan XXIII, 1",
            "addressLocality": "Gandia",
            "addressRegion": "Valencia",
            "postalCode": "46730",
            "addressCountry": "ES"
        },
        "geo": {
            "@type": "GeoCoordinates",
            "latitude": 38.9967,
            "longitude": -0.1847
        },
        "hasMap": "https://www.google.com/maps/search/?api=1&query=VidaHome+Inmobiliaria+Gandia",
        "areaServed": [
            { "@type": "City", "name": "Gandía" },
            { "@type": "Place", "name": "Grau de Gandía" },
            { "@type": "Place", "name": "Playa de Gandía" },
            { "@type": "Place", "name": "La Safor" },
            { "@type": "Place", "name": "Costa Valenciana" },
            { "@type": "City", "name": "Oliva" },
            { "@type": "City", "name": "Daimús" },
            { "@type": "City", "name": "Bellreguard" },
            { "@type": "City", "name": "Piles" },
            { "@type": "City", "name": "Miramar" }
        ],
        "knowsLanguage": ["es", "en", "fr", "de", "it", "pl"],
        "priceRange": "€€€",
        "currenciesAccepted": "EUR",
        // APIVA = Asociación Provincial de Agentes Inmobiliarios de Valencia.
        // Nº real tomado de messages/es.json (apivaBadge) — no inventado.
        "memberOf": {
            "@type": "Organization",
            "name": "APIVA",
            "identifier": "0236"
        },
        // reviewCount/ratingValue vienen de src/data/googleReviews.ts (fuente
        // única ya curada a mano por JC) — nunca un número nuevo aquí.
        "aggregateRating": {
            "@type": "AggregateRating",
            "ratingValue": GOOGLE_RATING_DISPLAY.replace(',', '.'),
            "reviewCount": GOOGLE_REVIEW_COUNT,
            "bestRating": "5"
        },
        "openingHoursSpecification": [
            {
                "@type": "OpeningHoursSpecification",
                "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
                "opens": "09:00",
                "closes": "14:00"
            },
            {
                "@type": "OpeningHoursSpecification",
                "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
                "opens": "17:00",
                "closes": "19:00"
            },
            {
                "@type": "OpeningHoursSpecification",
                "dayOfWeek": ["Saturday"],
                "opens": "09:30",
                "closes": "13:30"
            }
        ],
        "sameAs": [
            "https://www.instagram.com/vidahome.es/",
            "https://www.facebook.com/profile.php?id=100063569293433",
            "https://www.youtube.com/channel/UCU1h15pIZyix1JecTuINHeQ",
            "https://www.idealista.com/pro/vidahome/",
            GOOGLE_PROFILE_URL
        ]
    };

    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: safeJsonLd(agentSchema) }}
        />
    );
}
