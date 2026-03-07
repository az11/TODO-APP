# Nastavitev dnevnega email obvestila

Aplikacija lahko vsak dan ob nastavljeni uri (privzeto 08:30) pošlje email s seznamom vaših nalog za ta dan.

## Predpogoj

Za pošiljanje e-pošte iz brskalnika uporabljamo brezplačno storitev **EmailJS**.
Brezplačen paket omogoča **200 emailov na mesec** (dovolj za dnevna obvestila).

## Koraki nastavitve

### 1. Ustvarite račun na EmailJS

1. Obiščite [emailjs.com](https://www.emailjs.com/)
2. Kliknite **Sign Up** in ustvarite brezplačen račun

### 2. Dodajte email storitev

1. V EmailJS nadzorni plošči kliknite **Email Services**
2. Kliknite **Add New Service**
3. Izberite vašega ponudnika (Gmail, Outlook, itd.)
4. Povežite vaš email račun
5. Zapišite si **Service ID** (npr. `service_abc123`)

### 3. Ustvarite predlogo (Template)

1. Kliknite **Email Templates** > **Create New Template**
2. Nastavite predlogo:

**Subject (Zadeva):**
```
{{subject}}
```

**To Email:**
```
{{to_email}}
```

**Content (HTML vsebina):**
```html
<h2>Dnevna TODO lista - {{date}}</h2>

<p><strong>Statistika:</strong> {{stats}}</p>

<hr>

{{{task_list}}}

<hr>
<p style="color: #6B7280; font-size: 12px;">
  Poslano iz vaše Todo App aplikacije
</p>
```

3. Shranite predlogo in zapišite **Template ID** (npr. `template_xyz789`)

### 4. Pridobite Public Key

1. Kliknite **Account** > **General**
2. Kopirajte **Public Key** (npr. `user_AbCdEfG123`)

### 5. Nastavite v aplikaciji

1. Odprite Todo App
2. Kliknite ikono **zobnika** (Nastavitve) v zgornjem desnem kotu
3. Vnesite:
   - **Email naslov:** ales.zupancic@shuili.si (ali drug naslov)
   - **Ura pošiljanja:** 08:30 (ali druga ura)
   - **Service ID:** vaš Service ID iz koraka 2
   - **Template ID:** vaš Template ID iz koraka 3
   - **Public Key:** vaš Public Key iz koraka 4
4. Vklopite stikalo **Omogoči dnevni email**
5. Kliknite **Pošlji testni email** za preizkus

## Pomembne opombe

- Email se pošlje samo ko je aplikacija odprta v brskalniku ob nastavljeni uri
- Za zanesljivo dnevno pošiljanje mora biti aplikacija odprta na telefonu ali računalniku
- Brezplačen EmailJS paket: 200 emailov/mesec, 2 predlogi
- Vsi podatki (Service ID, Template ID, Public Key) se shranijo lokalno v brskalniku

## Viber obvestila

Viber obvestila trenutno niso podprta, ker Viber Bot API zahteva backend strežnik.
Za Viber bi potrebovali dodatno strežniško infrastrukturo.

## Pomoč

Če imate težave z nastavitvijo, preverite:
1. Ali so vsi trije EmailJS podatki pravilno vneseni
2. Ali je email storitev pravilno povezana v EmailJS
3. Ali predloga vsebuje pravilne spremenljivke ({{subject}}, {{to_email}}, {{task_list}}, {{date}}, {{stats}})
