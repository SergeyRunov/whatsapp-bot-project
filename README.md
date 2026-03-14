# WhatsApp Residence Bot Starter

To jest prosty starter projektu:
- formularz online dla karty pobytu,
- walidacja wymaganych pól,
- upload plików,
- wynik: `INCOMPLETE` albo `APPROVED_FOR_PAYMENT`,
- mock wiadomości WhatsApp po wysłaniu formularza.

## Co jest w środku
- `server.js` — serwer Express
- `config/residenceForm.json` — pytania formularza
- `config/messages.json` — komunikaty bota
- `public/index.html` — formularz web
- `data/` — zapisane zgłoszenia po wysłaniu
- `uploads/` — przesłane pliki

## Jak uruchomić
1. Zainstaluj Node.js 18+.
2. Otwórz terminal w folderze projektu.
3. Uruchom:

```bash
npm install
npm start
```

4. Otwórz w przeglądarce:

```text
http://localhost:3000/form
```

## Jak to działa
- formularz czyta pytania z `config/residenceForm.json`,
- nie pozwala przejść dalej bez wymaganych pól,
- po kliknięciu `Wyślij` serwer jeszcze raz sprawdza dane,
- jeśli wszystko poprawne, pokazuje cenę 1200 PLN i metody płatności,
- jeśli są błędy, pokazuje listę braków.

## Co zmienić dalej
- podłączyć prawdziwe WhatsApp API (Meta / Twilio / 360dialog),
- podłączyć bazę danych PostgreSQL,
- dodać prawdziwe płatności (Stripe / PayU / Przelewy24),
- rozbudować pytania do 45+.
