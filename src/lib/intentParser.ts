
export type Intent =
  | { type: 'price'; product: string }
  | { type: 'quantity_for_money'; product: string; rupees: number }
  | {
      type: 'money_for_quantity'
      product: string
      quantity: number
      unit?: 'g' | 'kg' | 'ml' | 'l' | 'piece'
    }
  | { type: 'unknown' }

const numberWords: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4,
  five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, fifteen: 15,
  twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  hundred: 100,
  शून्य: 0, एक: 1, दो: 2, तीन: 3, चार: 4,
  पांच: 5, पाँच: 5, छह: 6, सात: 7, आठ: 8,
  नौ: 9, दस: 10, पंद्रह: 15, बीस: 20,
  तीस: 30, चालीस: 40, पचास: 50, साठ: 60,
  सत्तर: 70, अस्सी: 80, नब्बे: 90, सौ: 100
}

function replaceNumberWords(text: string): string {
  return text.replace(
    /\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred)\b|शून्य|एक|दो|तीन|चार|पांच|पाँच|छह|सात|आठ|नौ|दस|पंद्रह|बीस|तीस|चालीस|पचास|साठ|सत्तर|अस्सी|नब्बे|सौ/giu,
    word => String(numberWords[word.toLocaleLowerCase()] ?? word)
  )
}

function cleanProduct(value: string): string {
  return value
    .replace(/[?।,.!]/g, '')
    .replace(/^(?:का|की|के|में|me|ka|ki|ke)\s+/i, '')
    .replace(
      /\s*(?:का भाव क्या है|की कीमत क्या है|का रेट क्या है|का भाव बताओ|का rate kya hai|का price|की price|kitne ki hai|kitna hai|kya hai|मिलेगा|मिलेगी|मिलेंगे|बताओ|बताइए|चाहिए|milega|milege|batao|kitna|kitne)\s*$/i,
      ''
    )
    .replace(/\s+/g, ' ')
    .trim()
}

function unitFromText(unit: string): 'g' | 'kg' | 'ml' | 'l' | 'piece' {
  if (/kg|kilogram|kilo|किलो/i.test(unit)) return 'kg'
  if (/ml/i.test(unit)) return 'ml'
  if (/litre|liter|लीटर|लीटर/i.test(unit)) return 'l'
  if (/piece|pieces|पीस|नग/i.test(unit)) return 'piece'
  return 'g'
}

export function parseIntent(raw: string): Intent {
  const text = replaceNumberWords(
    raw.toLocaleLowerCase().normalize('NFKC')
  )
    .replace(/[₹,?।]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!text) return { type: 'unknown' }

  // Budget: 50 रुपये में कितना चावल मिलेगा?
  let m = text.match(
    /^(\d+(?:\.\d+)?)\s*(?:रुपये|रु|rupees|rs\.?)\s*(?:में|me)\s*(?:कितना|कितने|kitna|kitne)?\s*(.+)$/
  )
  if (m) {
    return {
      type: 'quantity_for_money',
      rupees: Number(m[1]),
      product: cleanProduct(m[2])
    }
  }

  // Budget: how much rice for RS 30?
  m = text.match(
    /^how much (.+?) for\s*(?:rs\.?\s*|rupees\s*)?(\d+(?:\.\d+)?)\s*(?:rupees|rs\.?)?$/i
  )
  if (m) {
    return {
      type: 'quantity_for_money',
      product: cleanProduct(m[1]),
      rupees: Number(m[2])
    }
  }

  // Budget: 100 rupaye ka kitna chawal milega?
  m = text.match(
    /^(\d+(?:\.\d+)?)\s*(?:की|का|के|ki|ka|ke)\s*(.+?)\s*(?:कितनी|कितना|कितने|kitni|kitna|kitne)$/
  )
  if (m) {
    return {
      type: 'quantity_for_money',
      rupees: Number(m[1]),
      product: cleanProduct(m[2])
    }
  }

  // Quantity: 500 gram cheeni kitne ki hai?
  m = text.match(
    /^(\d+(?:\.\d+)?)\s*(g|gram|grams|kg|kilogram|ml|l|litre|liter|किलो|ग्राम|लीटर)\s+(.+)$/
  )
  if (m) {
    return {
      type: 'money_for_quantity',
      quantity: Number(m[1]),
      unit: unitFromText(m[2]),
      product: cleanProduct(m[3])
    }
  }

  // Quantity: how much for 2 kg rice?
  m = text.match(
    /^how much for\s*(\d+(?:\.\d+)?)\s*(g|gram|grams|kg|kilogram|kilo|ml|l|litre|liter)\s*(?:of)?\s*(.+)$/i
  )
  if (m) {
    return {
      type: 'money_for_quantity',
      quantity: Number(m[1]),
      unit: unitFromText(m[2]),
      product: cleanProduct(m[3])
    }
  }

  // Hindi quantity: दो किलो चावल का भाव बताओ
  m = text.match(
    /^(\d+(?:\.\d+)?)\s*(g|gram|grams|kg|kilogram|ml|l|litre|liter|किलो|ग्राम|लीटर)\s*(?:का|की|के)?\s*(.+)$/
  )
  if (m) {
    return {
      type: 'money_for_quantity',
      quantity: Number(m[1]),
      unit: unitFromText(m[2]),
      product: cleanProduct(m[3])
    }
  }

  // Price lookup
  m = text.match(
    /^(.+?)\s*(?:का भाव क्या है|की कीमत क्या है|का रेट क्या है|का भाव बताओ|का rate kya hai)$/i
  )
  if (m) {
    return { type: 'price', product: cleanProduct(m[1]) }
  }

  m = text.match(
    /^(?:price of|price for|what is the price of|rate of)\s*(.+)$/i
  )
  if (m) {
    return { type: 'price', product: cleanProduct(m[1]) }
  }

  return { type: 'unknown' }
}
