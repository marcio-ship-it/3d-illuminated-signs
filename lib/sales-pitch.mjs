// Classify the visitor's own words, never a product name, generated form
// summary, country, or email domain. A hold must be reviewable.
export function isSalesPitch(message) {
  const text = String(message || "").slice(0, 10000).normalize("NFKC").toLowerCase()
    .replace(/[’‘]/g, "'").replace(/[-‐‑–—\s]+/g, " ");
  const any = patterns => patterns.some(pattern => pattern.test(text));

  // A request for our work takes priority over the customer's description
  // of their business or advertising copy they want reproduced.
  if (any([
    /\b(?:please (?:can you |could you )?|(?:can|could|would) you (?:please )?)(?:quote|price|print|make|supply|install|produce|cut|fabricate|wrap|engrave|design|send (?:me |us )?a quote)\b/,
    /\b(?:request(?:ing)?|need|after|(?:we|i)(?: would|'d) like|looking for|get|obtain|provide us with|you (?:could )?provide|send (?:us|me)) (?:a |an |your )?(?:quote|quotation|estimate|pricing)\b/,
    /\b(?:how much (?:would|does|do|to|for)|your quote|site inspection|our (?:order|quote|invoice) (?:number|ref)|job application|applying for|as (?:you )?requested|your purchase order|your order (?:is|has|number))\b/,
    /\b(?:we|i)(?:'d like|'re looking|'m looking| need| want| require| are looking| am looking)\b.{0,100}\b(?:signs?|signage|decals?|panels?|banners?|stickers?|printing|printed|wraps?|fabrication|cutting|installation|engraving|frosting|lettering|cut|installed|wrapped|made)\b/,
    /\b(?:would you (?:like|prefer|accept)|do you (?:need|accept|prefer)) (?:the |our |my )?(?:artwork|files?|designs?|logo|drawings?|pdfs?)\b/,
    /\b(?:i|we) can (?:supply|provide|send) (?:you )?(?:my |our |the )?(?:print ready |vector )?(?:artwork|files?|logo|drawings?)\b/,
    /\b(?:please find (?:our |my )?quote request|quote (?:me|us) (?:for|on)|(?:the )?(?:sign|banner|decal|lettering|window|artwork) (?:should |will |to |must )?(?:read|say|says)|(?:text|wording|copy) (?:on|for) (?:the|our|my) (?:sign|banner|window))\b/,
  ])) return false;

  // Unambiguous offers addressed to the recipient.
  if (any([
    /\b(?:we|i) (?:can |will |offer to )?(?:help you )?(?:boost|improve|increase|grow|rank|optimi[sz]e|redesign|promote) your (?:web ?site|online (?:presence|visibility)|google (?:rankings?|rating)|search rankings?|organic traffic)\b/,
    /\b(?:we|i) (?:can |will )?(?:generate|bring) (?:you )?(?:more |qualified |exclusive ){0,3}leads for (?:you|your business)\b/,
    /\b(?:can i pay for|i pay to place|we pay for) .{0,32}\blink\b.{0,65}\b(?:articles?|site|website|blog)\b/,
    /\bwe can place your (?:company|business) ahead of competitors in search\b/,
    /\byour brand appearing first when customers search online\b.{0,100}\bwe can launch\b/,
    /\b(?:we|i) (?:can )?(?:offer|provide|speciali[sz]e in) (?:affordable |professional |custom |local )?(?:seo|web(?:site)? (?:design|development)|embroidery digiti[sz]ing|vector conversion|lead generation) services\b/,
    /\byour (?:web ?site|homepage)\b.{0,260}\b(?:redesign concept|new mockup|free seo (?:report|audit))\b.{0,100}\b(?:like to see|open to|love for you to see)\b/,
    /\b(?:we|i) (?:can |would love to |would like to )?(?:sell you|supply your (?:business|company|shop|team) with|offer you (?:a free|our|discounted)|beat your (?:current )?(?:prices?|rates?))\b/,
    // Cold-outreach sellers: they message strangers' forms and offer to do it for us.
    /\bwe (?:can |will )?(?:send|submit|deliver|post)\b.{0,60}\b(?:through|via|to|into|using) (?:the |their )?(?:website )?contact forms\b.{0,60}\b(?:target|prospects?|customers'|websites)\b/,
    /\b(?:tell (?:me|us) who you sell to|if you sell to other businesses,? (?:i|we)(?:'ll| will| can))\b/,
    /\b(?:i|we)(?:'ll| will| can) (?:run|send) \d[\d,]* (?:messages |emails |of these )?for you (?:for )?free\b/,
    /\bhas your company used\b.{0,120}\b(?:share|introduce|offer) (?:you )?our (?:latest|new)\b/,
    /\bour company (?:has|have) (?:some |a )?new (?:designs?|products?|models?)\b.{0,120}\bif you(?:'re| are)? interested (?:to |in )?learn(?:ing)? more\b/,
  ])) return true;

  // A factory or maker introducing itself AND asking to become our supplier or
  // partner. Neither half is enough, and any sign of a buying request wins.
  const introducesMaker = any([
    /\b(?:this is|i am|i'm|my name is) .{2,30}? (?:from|of|with) .{0,45}\b(?:factory|manufacturer)\b/,
    /\bwe are .{1,30}, an? (?:professional |leading |speciali[sz]ed )?(?:manufacturer|factory|supplier) of\b/,
    /\bmanufacturers? in china\b.{0,80}\bour advantages\b/,
    /\bwe speciali[sz]e in\b.{0,160}\bour products (?:are|meet|comply)\b/,
  ]);
  const asksToPartner = any([
    /\bhope (?:we can|to) .{0,60}\b(?:cooperat(?:e|ion)|collaborat(?:e|ion)|partnership)\b/,
    /\b(?:serve as|be|become) your (?:oem |trusted |reliable |long term )?(?:supplier|manufacturer)\b/,
  ]);
  const mayBeBuying = any([
    /\b(?:needs?|require|quote|quotation|looking for|new (?:signs?|signage)|(?:signs?|signage) for (?:the|my|an?)|enquir(?:y|e|ing)|inquir(?:y|e|ing)|for our|for all our|our (?:new )?(?:building|shop|shops|store|stores|shopfront|office|premises|site|warehouse|reception|entrance|vehicles?|logo|artwork|drawings?))\b/,
  ]);
  if (introducesMaker && asksToPartner && !mayBeBuying) return true;

  // An offer paired with a sales invitation works across industries.
  // Dimensions and technical specs alone tell us nothing about who is buying.
  const seller = any([
    /\b(?:i represent|i run|i own|i'm (?:with|from)|we run|we operate|we're from) (?:a |an )?.{0,45}\b(?:agency|studio|factory|consultancy|manufacturer|distributor|supplier)\b/,
    /\b(?:our team|our company|our agency) (?:helps?|speciali[sz]es?|offers?|supplies|provides?|manufactures?|can help)\b/,
    /\b(?:we|i)(?:'ve been|'re|'m| have been| are| am)? (?:also |can (?:also )?|will |would (?:be (?:happy|glad|pleased) to |like to )?)?(?:offer(?:ing)?|provid(?:e|ing)|help|handle|prepare|convert|speciali[sz]e|publish|remove|design|built|take overflow|manufactur(?:e|ing)|supply(?:ing)?|produc(?:e|ing)|export(?:ing)?|sell(?:ing)?|wholesale|distribute|ship|source|deliver|save you)\b/,
    /\b(?:our (?:screens|services|products|solutions|factory|software|platform|rates|catalogue?|competitive pricing)|outsource (?:your|to us)|(?:we are|we're) (?:a |an )?(?:professional|leading|speciali[sz]ed|manufacturer|supplier|factory|distributor)|no upfront payment)\b/,
    /\b(?:manufacturer|supplier|exporter|distributor|producer|factory) (?:of|for|based in|speciali[sz]ing in)\b/,
    /\b(?:we|i)(?:'ll| can| would be happy to) (?:send|share|offer|give) (?:you )?(?:a |our )?(?:free|competitive|custom|price list|catalogue?|proposal|quotation|quote|demo)\b/,
  ]);
  return seller && any([
    /\b(?:free (?:trial|samples?|audit|business audit|of charge|consultation|demo|test|proposal)|first .{0,32} free|for free|no upfront cost|factory direct|direct factory imports?|wholesale pric(?:es?|ing)|competitive (?:prices?|pricing|rates?|quotes?)|in touch with (?:your )?(?:procurement|purchasing)|oem[ /]+odm|fob (?:or cif )?(?:prices?|quote))\b/,
    /\b(?:are you (?:interested|open to)|if (?:you are |you're )?interested|would you (?:like|be open|be interested)|reply ["']?yes|book a (?:call|demo)|send (?:us|me) (?:your|a sample)|open to (?:a |an )?(?:quick |short |brief )?(?:call|chat|demo|meeting)|can i (?:send|share|show) you|(?:schedule|arrange) a (?:quick |short |brief )?(?:call|chat|demo|meeting))\b/,
    /\b(?:for your (?:business|company|website|shop)|your (?:rankings?|rating|online presence|search visibility)|grow your business|contact (?:us |me )?(?:on|via) whatsapp|handles? (?:your )?(?:purchasing|procurement|sourcing)|(?:purchasing|procurement) (?:manager|team|department)|if you (?:ever )?need|(?:send|share) (?:you )?(?:our |a )?(?:price list|catalogue?|brochure)|(?:please |feel free to )?contact us (?:for|if)|let me know if you (?:would like|want to see|are interested)|(?:do|would) you have any (?:upcoming|current)|supply options for your choice)\b/,
  ]);
}
