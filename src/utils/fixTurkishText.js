function fixTurkishText(text) {
  if (!text) return '';

  try {
    let fixed = Buffer.from(text, 'latin1').toString('utf8');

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

    fixed = fixed.replace(/\?/g, '');

    fixed = fixed.replace(/[^\x00-\x7F]/g, function (char) {
      const turkishChars = 'ğüşıöçĞÜŞİÖÇ';
      if (turkishChars.includes(char)) return char;
      return '';
    });

    return fixed.trim();

  } catch (e) {
    console.log("⚠️ Karakter dönüşüm hatası:", e.message);
    return text;
  }
}

module.exports = fixTurkishText;