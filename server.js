console.log("######## SERVER VERSION 2 ########");
process.env.NODE_OPTIONS = '--input-type=commonjs';
const express = require('express');
const axios = require('axios');
const OpenAI = require('openai');
require('dotenv').config();

const app = express();
app.use(express.json());

console.log('✅ Kütüphaneler yüklendi');

// === TÜRKÇE KARAKTER DÜZELTME FONKSİYONU ===
function fixTurkishText(text) {
  if (!text) return '';
  
  try {
    // 1. Adım: Buffer ile Latin1'den UTF-8'e dönüştür
    let fixed = Buffer.from(text, 'latin1').toString('utf8');
    
    // 2. Adım: Bozuk karakterleri düzelt
    const charMap = {
      'Ä±': 'ı',
      'ÄŸ': 'ğ',
      'Ã¼': 'ü',
      'Ã§': 'ç',
      'ÅŸ': 'ş',
      'Ã¶': 'ö',
      'Ä°': 'İ',
      'Ãœ': 'Ü',
      'Ã‡': 'Ç',
      'Åž': 'Ş',
      'Ã–': 'Ö',
      'ÄŸ': 'ğ',
      'Ä±': 'ı',
      'Ã¢': 'â',
      'Ã®': 'î',
      'Ã»': 'û',
      'â„¢': '™',
      'â€š': '‚',
      'â€ž': '„',
      'â€¦': '…',
      'â€ ': ' ',
      'â€“': '–',
      'â€”': '—',
      'â€˜': '‘',
      'â€™': '’',
      'â€œ': '“',
      'â€': '”',
      'â€¢': '•',
      'â–º': '►',
      'â—': '◊'
    };
    
    for (const [key, value] of Object.entries(charMap)) {
      fixed = fixed.replace(new RegExp(key, 'g'), value);
    }
    
    // 3. Adım: Kalan sorunlu karakterleri temizle
    fixed = fixed.replace(/\?/g, '');
    fixed = fixed.replace(/[^\x00-\x7F]/g, function(char) {
      // Türkçe karakterleri koru
      const turkishChars = 'ğüşıöçĞÜŞİÖÇ';
      if (turkishChars.includes(char)) return char;
      return '';
    });
    
    return fixed.trim();
  } catch (e) {
    console.log('⚠️ Karakter dönüşüm hatası:', e.message);
    return text;
  }
}

console.log('✅ Türkçe karakter düzeltme fonksiyonu yüklendi');

// === OpenAI istemcisi ===
let openai;
try {
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY || 'sk-dummy-key'
  });
  console.log('✅ OpenAI istemcisi oluşturuldu');
} catch (error) {
  console.log('⚠️ OpenAI istemcisi oluşturulamadı');
}

// === RİSK ve KRİZ anahtar kelimeleri ===
const riskKeywords = [
  'intihar', 'ölmek istiyorum', 'canıma kıyacağım', 
  'kendime zarar', 'evden kaçtım', 'döveceğim', 
  'uyuşturucu', 'madde bağımlılığı'
];

const crisisKeywords = [
  'telefon', 'bilgisayar', 'tablet', 'ekran süresi', 
  'oyun', 'ders çalışmıyor', 'bağırdı', 'kapıyı çarptı',
  'söz dinlemiyor', 'odasına kapandı', 'konuşmuyor'
];

console.log('✅ Anahtar kelimeler tanımlandı');

// === ANA WEBHOOK ENDPOINT'i ===
app.post('/webhook', async (req, res) => {
  console.log('📩 Webhook çağrıldı!');
  
  // Gelen veriyi logla (ham hali)
  console.log('Ham veri:', JSON.stringify(req.body, null, 2));

  // Mesajı al ve Türkçe karakterleri düzelt
  let rawMessage = '';
if (req.body.messageData && req.body.messageData.textMessageData) {
  rawMessage = req.body.messageData.textMessageData.textMessage;
} else {
  rawMessage = req.body.message || req.body.text || '';
}
 // Gönderen bilgisini al
let sender = req.body.sender || req.body.from || '';
if (!sender && req.body.senderData) {
  sender = req.body.senderData.sender;
}

  // Türkçe karakterleri düzelt
  const userMessage = fixTurkishText(rawMessage);
  const fixedSender = fixTurkishText(sender);

  console.log(`👤 Gönderen: ${fixedSender}`);
  console.log(`💬 Düzeltilmiş Mesaj: ${userMessage}`);
  console.log("RAW:", rawMessage);
  console.log("FIXED:", fixTurkishText(rawMessage));

  if (!userMessage || userMessage.trim() === '') {
    console.log('⚠️ Mesaj içeriği boş');
    return res.sendStatus(200);
  }

  // Mesajı küçük harfe çevir (karşılaştırma için)
  const lowerMessage = userMessage.toLowerCase();

  // 1. KLİNİK RİSK KONTROLÜ
  if (riskKeywords.some(kelime => lowerMessage.includes(kelime))) {
    console.log('🚨 RİSK TESPİT EDİLDİ!');
    const reply = fixTurkishText(`⚠️ ÖNEMLİ UYARI

Paylaştığınız durum profesyonel değerlendirme gerektirmektedir.

Lütfen vakit kaybetmeden ALO 183 Sosyal Destek Hattı, YEDAM (115) veya bulunduğunuz ildeki çocuk ve ergen psikiyatrisi ile iletişime geçiniz.`);
    
    await sendWhatsAppMessage(fixedSender, reply);
    return res.sendStatus(200);
  }

  // 2. GÜNLÜK İLETİŞİM KRİZİ
  if (crisisKeywords.some(kelime => lowerMessage.includes(kelime))) {
    console.log('⚡ KRİZ TESPİT EDİLDİ!');
    const reply = fixTurkishText(`Yaşadığınız bu durum oldukça yıpratıcı olabilir.

1. Şu an odasına gitmeyin, kapısını çalmayın ve cihazı zorla almaya çalışmayın.
2. En az 20 dakika bekleyin.
3. Daha sonra yalnızca şu cümleyi söyleyin:

"Az önce ikimiz de çok öfkelendik. Bilgisayar süresi konusunda endişeliyim ama birbirimize bağırmamız hoşuma gitmiyor. Akşam bunu sakin sakin konuşalım."`);
    
    await sendWhatsAppMessage(fixedSender, reply);
    return res.sendStatus(200);
  }

  // 3. DİĞER DURUMLAR → OpenAI'ye sor
  if (openai && process.env.OPENAI_API_KEY) {
    console.log('🤖 OpenAI\'ye soruluyor...');
    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: `Sen bir pedagog sun. Adın YankıAI. 
            - Suçlama yapma.
            - Empatik ol.
            - Max 200 kelime.
            - Şiddetsiz iletişim (Marshall Rosenberg) prensipleriyle konuş.
            - Somut öneri ver.
            - Kesinlikle "size nasıl yardımcı olabilirim", "dosya yükleyin" gibi ifadeler kullanma.
            - Kendini yapay zeka olarak tanıtma.
            - Her zaman ebeveynle konuşan bir pedagog gibi konuş.`
          },
          {
            role: 'user',
            content: userMessage
          }
        ],
        max_tokens: 250,
        temperature: 0.7
      });

      let reply = completion.choices[0].message.content;
      reply = fixTurkishText(reply);
      console.log('✅ OpenAI cevap verdi');
      await sendWhatsAppMessage(fixedSender, reply);
    } catch (error) {
      console.error('❌ OpenAI hatası:', error.message);
      await sendWhatsAppMessage(fixedSender, 'Şu anda cevap veremiyorum. Lütfen daha sonra tekrar deneyin.');
    }
  } else {
    console.log('ℹ️ OpenAI anahtarı yok, varsayılan cevap gönderiliyor');
    await sendWhatsAppMessage(fixedSender, 'Merhaba! Ben YankıAI. Şu anda sistem ayarları üzerinde çalışıyorum. En kısa sürede tam destek sunacağım. Lütfen bana sorunuzu iletin, size yardımcı olmak isterim.');
  }

  res.sendStatus(200);
});

// === GREEN API üzerinden WhatsApp mesajı gönderme fonksiyonu ===
async function sendWhatsAppMessage(chatId, text) {
  // Mesajı her zaman terminalde göster
  console.log('📤 [MESAJ İÇERİĞİ]:');
  console.log('========================================');
  console.log(text);
  console.log('========================================');
  console.log(`📤 Alıcı: ${chatId}`);
  
  // Green API bilgileri yoksa test modu
  if (!process.env.GREEN_INSTANCE_ID || !process.env.GREEN_API_TOKEN) {
    console.log('ℹ️ [TEST MODU] Green API bilgileri eksik, mesaj gönderilmedi.');
    return;
  }

  try {
    const url = `https://api.green-api.com/waInstance${process.env.GREEN_INSTANCE_ID}/sendMessage/${process.env.GREEN_API_TOKEN}`;
    await axios.post(url, {
      chatId: chatId,
      message: text
    });
    console.log('✅ WhatsApp mesajı gönderildi');
  } catch (error) {
    console.error('❌ Green API gönderim hatası:', error.message);
    if (error.response) {
      console.error('📄 Green API detay:', error.response.data);
    }
  }
}

// === ANA SAYFA ===
app.get('/', (req, res) => {
  res.send(`
    <h1>🧠 YankıAI Pedagog Asistanı</h1>
    <p>Webhook adresi: <code>/webhook</code></p>
    <p>Durum: ✅ Çalışıyor</p>
    <p>Türkçe karakter desteği: ✅ Aktif</p>
  `);
});

// === SUNUCUYU BAŞLAT ===
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n✅ YankıAI sunucusu çalışıyor, port: ${PORT}`);
  console.log(`📡 Webhook adresi: http://localhost:${PORT}/webhook`);
  console.log(`🌐 Ana sayfa: http://localhost:${PORT}/\n`);
});