/*
 * Miu Safety Companion — bộ phân tích cục bộ, không gọi mạng.
 * Đây là sàng lọc theo quy tắc và ngữ cảnh, không phải chẩn đoán hay LLM.
 */
(() => {
  'use strict';

  const CATEGORY_RULES = [
    ['self_harm', 'Khủng hoảng cảm xúc / an toàn bản thân', ['muon tu tu', 'khong muon song', 'tu lam hai ban than', 'lam hai ban than', 'tu lam dau minh', 'lam dau minh', 'muon ket thuc cuoc song', 'muon bien mat', 'tuyet vong', 'het hy vong']],
    ['emotional_distress', 'Khó khăn cảm xúc / cần hỗ trợ', ['co don', 'buon qua', 'xau ho', 'mac co', 'vo dung', 'mat niem tin', 'boi roi', 'ap luc hoc', 'khong biet noi voi ai', 'hoang loan', 'so hai']],
    ['grooming', 'Dụ dỗ, ép gặp hoặc giữ bí mật', ['nguoi lon la', 'hen gap', 'gap rieng', 'giu bi mat', 'gui anh rieng', 'anh rieng tu', 'ru di gap', 'cho tien neu gap', 'lam quen tren mang']],
    ['extortion', 'Tống tiền / đe dọa', ['tong tien', 'dang anh', 'tung anh', 'doa tung', 'doa dang', 'anh rieng tu', 'video rieng tu', 'neu khong chuyen', 'ep chuyen tien', 'blackmail']],
    ['authority_impersonation', 'Giả danh cơ quan chức năng', ['cong an', 'vien kiem sat', 'to an', 'co quan chuc nang', 'cong an mang', 'canh sat', 'dieu tra vien', 'tai khoan lien quan vu an']],
    ['otp', 'Đánh cắp OTP / mã xác thực', ['otp', 'ma xac thuc', 'ma xac nhan', 'ma bi mat', 'ma dang nhap', 'ma gui ve may', 'ma gui qua tin nhan']],
    ['account_takeover', 'Chiếm đoạt tài khoản', ['mat khau', 'tai khoan bi khoa', 'chiem tai khoan', 'bi hack', 'dang nhap la', 'doi mat khau', 'lay lai tai khoan', 'ma dang nhap']],
    ['deepfake', 'Giả mạo giọng nói / hình ảnh', ['deepfake', 'gia giong', 'giong noi giong me', 'nghe giong me', 'giong giong me', 'nghe giong bo', 'giong giong bo', 'video gia', 'anh bi cat ghep', 'cuoc goi gia', 'gia mao bang giọng', 'gia mao giong noi']],
    ['cyberbullying', 'Bắt nạt trên mạng', ['bat nat', 'che bai', 'xuc pham', 'lap nhom noi xau', 'dang bai boi nho', 'bi rac roi tren mang', 'doa danh', 'quay roi tren mang']],
    ['scholarship', 'Học bổng / tuyển chọn giả', ['hoc bong', 'hoc bong gia', 'trung tuyen hoc bong', 'nhan hoc bong', 'phi xet duyet', 'phi giu cho', 'hoc bong toan phan']],
    ['recruitment', 'Tuyển dụng / MMO đáng ngờ', ['cong tac vien', 'mmo', 'viec nhe luong cao', 'kiem tien online', 'tuyen dung', 'viec lam online', 'nap phi truoc', 'phi kich hoat']],
    ['online_shopping', 'Mua bán trực tuyến', ['mua hang', 'cua hang', 'don hang', 'giao hang', 'ship hang', 'shop', 'nguoi ban hang', 'chuyen khoan mua', 'san thuong mai']],
    ['game_scam', 'Lừa đảo trong game', ['game', 'nap game', 'xu game', 'qua game', 'skin', 'acc game', 'nick game', 'vat pham game']],
    ['social_scam', 'Giả mạo bạn bè / mạng xã hội', ['ban be', 'gia lam ban', 'nguoi gia lam ban', 'gia mao ban be', 'nguoi than', 'tai khoan moi', 'anh dai dien', 'mang xa hoi', 'facebook', 'zalo', 'instagram', 'xin tien gap']],
    ['privacy_violation', 'Xâm phạm quyền riêng tư', ['dia chi', 'truong lop', 'so dien thoai', 'anh rieng tu', 'thong tin ca nhan', 'chia se anh', 'quyen rieng tu', 'vi tri cua em']]
  ];

  const EMOTION_RULES = [
    ['fear', 'sợ hãi / lo lắng', ['so hai', 'so qua', 'lo qua', 'hoi lo', 'dang lo', 'run', 'bat an', 'kinh hai', 'em dang so']],
    ['panic', 'hoảng loạn', ['hoang loan', 'khong tho duoc', 'cuong cuong', 'mat binh tinh']],
    ['sadness', 'buồn bã', ['buon', 'khoc', 'ton thuong', 'that vong', 'met moi', 'dau long']],
    ['shame', 'xấu hổ / tự trách', ['xau ho', 'mac co', 'ngu qua', 'loi tai em', 'tai em het', 'em that te']],
    ['anger', 'tức giận', ['tuc gian', 'ghet', 'uc che', 'kho chiu', 'phan no']],
    ['loneliness', 'cô đơn', ['co don', 'khong ai nghe', 'khong co ai ben canh', 'khong ai tin em']],
    ['low_confidence', 'mặc cảm / mất tự tin', ['vo dung', 'kem coi', 'khong du gioi', 'em khong lam duoc', 'em te hai']],
    ['confusion', 'bối rối', ['boi roi', 'roi qua', 'khong biet lam sao', 'khong hieu', 'la sao', 'phan van']],
    ['distrust', 'mất niềm tin', ['mat niem tin', 'khong tin ai', 'khong con tin', 'nghi ngo moi nguoi']],
    ['pressure', 'bị gây áp lực', ['bi ep', 'ap luc', 'giuc', 'bat buoc', 'de doa', 'khong cho tu choi']],
    ['hopelessness', 'tuyệt vọng', ['tuyet vong', 'het hy vong', 'khong muon ton tai', 'muon bien mat', 'khong thay loi ra']]
  ];

  const RISK_LABELS = { low: 'Thấp', attention: 'Cần chú ý', high: 'Cao', urgent: 'Khẩn cấp' };

  function normalize(input) {
    let text = String(input ?? '').toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
    const slang = [
      [/\bko\b|\bkhum\b|\bhok\b|\bkhongg\b|\bkg\b/g, ' khong '],
      [/\bdc\b|\bduocg\b/g, ' duoc '],
      [/\bntn\b/g, ' nhu the nao '],
      [/\bmn\b/g, ' moi nguoi '],
      [/\bib\b/g, ' nhan tin '],
      [/\bacc\b/g, ' tai khoan '],
      [/\btk\b/g, ' tai khoan '],
      [/\bpass\b/g, ' mat khau '],
      [/\bo te pe\b/g, ' otp '],
      [/\bchyen\b/g, ' chuyen '],
      [/\bxuc phamg\b/g, ' xuc pham '],
      [/\blua ddao\b/g, ' lua dao '],
      [/\bma xac thuc\b/g, ' ma xac thuc ']
    ];
    for (const [pattern, replacement] of slang) text = text.replace(pattern, replacement);
    return text.replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function hasAny(text, patterns) { return patterns.some(pattern => text.includes(pattern)); }
  function matchesRule(text, rule) { return hasAny(text, rule[2]); }

  function classifyCategory(text) {
    const scores = CATEGORY_RULES.map(([id, label, patterns], index) => ({ id, label, index, score: patterns.reduce((n, p) => n + (text.includes(p) ? Math.min(2, Math.floor(p.length / 9) + 1) : 0), 0) }));
    // Risk-to-life signals must outrank scam topic words when both appear.
    const priority = ['self_harm', 'emotional_distress', 'grooming', 'extortion', 'authority_impersonation', 'otp', 'account_takeover', 'deepfake', 'cyberbullying', 'scholarship', 'recruitment', 'online_shopping', 'game_scam', 'social_scam', 'privacy_violation'];
    scores.sort((a, b) => b.score - a.score || priority.indexOf(a.id) - priority.indexOf(b.id));
    // Emotion words should not hide the concrete scam or safety topic.
    const topic = scores.find(item => item.id !== 'emotional_distress' && item.score > 0);
    const first = scores[0]?.id === 'emotional_distress' && topic ? topic : scores[0];
    if (!first || first.score === 0) return { id: 'other', label: 'Tình huống khác', confidence: 'low' };
    return { id: first.id, label: first.label, confidence: first.score >= 3 ? 'high' : 'medium' };
  }

  function detectEmotions(text) {
    const found = EMOTION_RULES.filter(rule => matchesRule(text, rule)).map(([id, label]) => ({ id, label }));
    if (found.length > 1) found.unshift({ id: 'mixed', label: 'cảm xúc pha trộn' });
    return found;
  }

  function isKnowledgeQuestion(text) {
    return hasAny(text, ['la gi', 'la sao', 'hoc ve', 'dang hoc', 'hoc cach nhan biet', 'cach nhan biet', 'dang tim hieu', 'tim hieu', 'hoi de biet', 'huong dan nhan biet', 'vi du ve', 'trong bai hoc']) &&
      !hasAny(text, ['em da gui', 'em vua gui', 'em da chuyen', 'em vua chuyen', 'em da bam', 'em da nhap', 'dang de doa', 'dang ep', 'dang doi em', 'dang gap', 'dang bi giu', 'dang bi bat', 'dang bi danh', 'dang o truoc cua', 'ngay luc nay', 'ngay bay gio']);
  }

  function detectSignals(text, category) {
    const hasSuspiciousRequest = hasAny(text, ['xin otp', 'gui otp', 'gui ma', 'cho ma', 'xin ma', 'nhap ma', 'gui mat khau', 'xin mat khau', 'chuyen tien', 'nap phi', 'bam link', 'nhan link', 'gui anh rieng', 'hen gap rieng', 'giu bi mat', 'doa dang', 'doa tung', 'ep chuyen tien', 'gia han ngay', 'xac minh tai khoan']);
    const hasActionTaken = hasAny(text, ['da gui otp', 'da gui ma', 'da gui mat khau', 'da chuyen tien', 'da nap tien', 'da nop phi', 'da nhap mat khau', 'da nhap ma', 'da bam link', 'em gui otp roi', 'em chuyen tien roi', 'em gui anh roi', 'da gui anh rieng', 'da nop phi cho', 'da nhap mat khau vao']);
    const hasImmediatePhysical = hasAny(text, ['dang bi giu', 'dang bi bat', 'dang bi danh', 'dang o truoc cua', 'dang doi em truoc cong', 'dang doi truoc cong', 'dang dung truoc cong', 'dung truoc cong', 'dang o canh em', 'sap gap nguoi do bay gio', 'ep em di gap', 'bao se den nha em ngay', 'dang theo doi em', 'doa danh em ngay']);
    const selfHarmMention = hasAny(text, ['tu tu', 'tu lam hai ban than', 'lam hai ban than', 'tu lam dau minh', 'lam dau minh', 'ket thuc cuoc song', 'khong muon song', 'khong muon ton tai']);
    const negatedSelfHarm = hasAny(text, ['khong muon tu tu', 'khong dinh tu tu', 'khong muon tu lam hai', 'khong co y dinh tu lam hai', 'khong muon lam dau minh', 'khong muon tu lam dau minh']);
    const hypotheticalSelfHarm = text.includes('neu ') && !hasAny(text, ['ngay luc nay', 'toi nay', 'dang cam thay', 'da lam']);
    const firstPersonIntent = hasAny(text, ['em muon tu tu', 'minh muon tu tu', 'em muon tu lam hai', 'minh muon tu lam hai', 'em muon lam dau minh', 'minh muon lam dau minh', 'em dinh tu lam hai', 'em dinh lam dau minh', 'minh dinh lam dau minh', 'em sap tu lam hai', 'em sap lam dau minh', 'em dang nghi den viec tu lam hai', 'em dang nghi den viec tu tu', 'em khong muon song nua', 'minh khong muon song nua', 'em dang cam thay muon bien mat', 'em muon ket thuc cuoc song']);
    const selfHarmIntent = selfHarmMention && !negatedSelfHarm && !hypotheticalSelfHarm && firstPersonIntent;
    const hopeless = hasAny(text, ['em tuyet vong', 'minh tuyet vong', 'em het hy vong', 'minh het hy vong', 'em khong muon ton tai', 'em khong thay loi ra', 'minh khong thay loi ra']);
    const imminentExtortion = category.id === 'extortion' && hasAny(text, ['trong vai phut', 'ngay bay gio', 'sap dang', 'se dang ngay', 'dang gui cho moi nguoi']);
    const threatWithMeeting = category.id === 'grooming' && hasAny(text, ['toi nay', 'ngay luc nay', 'dang doi em', 'dang o truoc cua', 'ep em di gap']);
    const repeatedHarm = hasAny(text, ['ngay nao cung', 'nhieu tuan', 'lap lai nhieu lan', 'lien tuc', 'khong dung lai']) && hasAny(text, ['bat nat', 'boi nho', 'xuc pham', 'che bai']);
    return { hasSuspiciousRequest, hasActionTaken, hasImmediatePhysical, selfHarmMention, selfHarmIntent, negatedSelfHarm, hopeless, imminentExtortion, threatWithMeeting, repeatedHarm };
  }

  function detectRisk(text, category, emotions, signals) {
    const educational = isKnowledgeQuestion(text);
    const explicitDanger = signals.hasImmediatePhysical || signals.selfHarmIntent || signals.imminentExtortion || signals.threatWithMeeting;
    if (educational && !explicitDanger && !signals.hasActionTaken) return { level: 'low', confidence: 'medium', reason: 'Câu hỏi mang tính tìm hiểu, chưa cho thấy sự cố đang diễn ra.' };
    if (explicitDanger) return { level: 'urgent', confidence: 'high', reason: 'Có dấu hiệu nguy hiểm đang xảy ra hoặc sắp xảy ra.' };
    if (signals.hopeless || signals.hasActionTaken || signals.repeatedHarm || (category.id === 'extortion' && signals.hasSuspiciousRequest) || (category.id === 'grooming' && signals.hasSuspiciousRequest) || (category.id === 'privacy_violation' && hasAny(text, ['da dang', 'da gui cho nguoi khac', 'bi phat tan']))) {
      return { level: 'high', confidence: 'high', reason: 'Có việc đã xảy ra, đang bị ép buộc, hoặc cảm xúc cần người lớn hỗ trợ.' };
    }
    if (category.id !== 'other' || signals.hasSuspiciousRequest || emotions.some(e => ['fear', 'pressure', 'hopelessness'].includes(e.id))) {
      return { level: 'attention', confidence: category.id === 'other' ? 'low' : 'medium', reason: 'Có dấu hiệu cần bình tĩnh kiểm tra trước khi làm theo.' };
    }
    return { level: 'low', confidence: 'low', reason: 'Chưa có dấu hiệu cụ thể về nguy cơ hiện tại.' };
  }

  function analyze(input, ageBand = 'unknown') {
    const normalized = normalize(input);
    const category = classifyCategory(normalized);
    const emotions = detectEmotions(normalized);
    const signals = detectSignals(normalized, category);
    const risk = detectRisk(normalized, category, emotions, signals);
    const emotionText = emotions.filter(item => item.id !== 'mixed').slice(0, 2).map(item => item.label);
    const under13 = ageBand === 'under13';
    const pronoun = under13 ? 'con' : ageBand === '13_15' ? 'em' : 'bạn';
    const trustedAdult = under13 ? 'người lớn con tin tưởng' : 'người lớn đáng tin cậy';
    const response = buildResponse({ normalized, category, emotions, risk, signals, trustedAdult, under13, pronoun });
    return {
      category: category.id,
      categoryLabel: category.label,
      emotionIds: emotions.map(item => item.id),
      emotions: emotionText,
      mixedEmotion: emotions.some(item => item.id === 'mixed'),
      risk: risk.level,
      riskLabel: RISK_LABELS[risk.level],
      confidence: risk.confidence,
      reason: risk.reason,
      response,
      ageBand,
      privacy: { storesMessage: false, sendsMessage: false, asksForSensitiveData: false }
    };
  }

  function buildResponse(context) {
    const { category, emotions, risk, signals, trustedAdult, under13, pronoun } = context;
    const emotionalLine = emotions.length
      ? `Miu nghe có thể ${pronoun} đang ${emotions.filter(item => item.id !== 'mixed').slice(0, 2).map(item => item.label).join(' và ')}. Miu có thể đoán chưa đúng, nhưng ${pronoun} không cần tự xử lý một mình.`
      : `Cảm ơn ${pronoun} đã kể. Miu sẽ cùng ${pronoun} xem bước an toàn tiếp theo.`;
    let text = '';
    let actions = [];
    let question = '';

    if (risk.level === 'urgent' && (signals.selfHarmIntent || signals.hopeless)) {
      text = `${emotionalLine} Hãy đến ngay chỗ ${trustedAdult} và nói rõ rằng ${pronoun} cần họ ở cạnh. Đừng ở một mình lúc này. Nếu có nguy hiểm ngay, nhờ người lớn gọi 112; trẻ em cũng có thể gọi 111 để được hỗ trợ.`;
      actions = ['Đi đến chỗ người lớn tin cậy ngay.', 'Nếu nguy hiểm đang xảy ra, nhờ người lớn gọi 112; gọi 111 để được hỗ trợ trẻ em.'];
      question = under13 ? 'Con đang ở cạnh người lớn con tin tưởng không?' : `${pronoun[0].toLocaleUpperCase('vi') + pronoun.slice(1)} đang ở cạnh một người lớn đáng tin cậy không?`;
    } else if (risk.level === 'urgent') {
      text = `${emotionalLine} Đi ngay tới nơi an toàn có người lớn hoặc nhân viên đáng tin. Đừng đi gặp người đó hay tự thương lượng. Nếu nguy hiểm đang xảy ra, nhờ người lớn gọi 112 ngay; nếu liên quan đến xâm hại trẻ em, gọi 111.`;
      actions = ['Đi đến nơi an toàn và báo người lớn ngay.', 'Nếu nguy hiểm đang xảy ra, nhờ người lớn gọi 112; gọi 111 khi cần hỗ trợ bảo vệ trẻ em.'];
      question = under13 ? 'Con có thể đến chỗ người lớn con tin tưởng ngay không?' : 'Bạn có thể đến chỗ người lớn đáng tin cậy ngay không?';
    } else if (risk.level === 'high' && (category.id === 'self_harm' || signals.hopeless)) {
      text = `${emotionalLine} Hãy nói ngay với ${trustedAdult} và nhờ họ ở cạnh ${pronoun}. Nếu ${pronoun} có thể làm đau mình ngay lúc này, hãy đến chỗ an toàn có người lớn và nhờ họ gọi 112; ${pronoun} cũng có thể gọi 111 để được hỗ trợ trẻ em.`;
      actions = [`Nói ngay với ${trustedAdult}; nhờ họ ở cạnh ${pronoun}.`, 'Nếu nguy cơ xảy ra ngay, đến chỗ an toàn và nhờ người lớn gọi 112; gọi 111 để được hỗ trợ trẻ em.'];
      question = under13 ? 'Con đang ở cạnh người lớn con tin tưởng không?' : `${pronoun[0].toLocaleUpperCase('vi') + pronoun.slice(1)} đang ở cạnh một người lớn đáng tin cậy không?`;
    } else if (risk.level === 'high') {
      text = `${emotionalLine} Dừng liên lạc và đừng gửi thêm tiền, mã, mật khẩu hay ảnh. Hãy báo ${trustedAdult} ngay. Nếu an toàn, giữ lại tin nhắn làm bằng chứng; đừng chuyển tiếp ảnh riêng tư. Nếu đã lộ tài khoản, nhờ người lớn cùng mở ứng dụng/trang chính thức để bảo vệ tài khoản.`;
      actions = ['Dừng liên lạc; không gửi thêm tiền hoặc thông tin.', `Báo ${trustedAdult} ngay.`, 'Giữ bằng chứng an toàn; nhờ người lớn bảo vệ tài khoản qua kênh chính thức.'];
      if (signals.hasActionTaken || signals.hasSuspiciousRequest) question = under13 ? 'Con đã nói với người lớn con tin tưởng chưa?' : 'Bạn đã báo cho người lớn đáng tin cậy chưa?';
    } else if (risk.level === 'attention') {
      text = `${emotionalLine} Chưa cần làm theo hay bấm link. Hãy dừng lại, kiểm tra qua kênh chính thức và hỏi ${trustedAdult} trước khi trả lời, gặp ai hoặc chia sẻ thông tin.`;
      actions = ['Tạm dừng; không bấm link, gửi tiền, OTP, mật khẩu hay ảnh riêng tư.', `Kiểm tra cùng ${trustedAdult}.`];
      question = under13 ? 'Người đó có đang xin con gửi mã, tiền hoặc ảnh không?' : `Người đó có đang yêu cầu ${pronoun} gửi mã, tiền hoặc ảnh không?`;
    } else {
      text = category.id === 'other'
        ? `Miu chưa thấy đủ thông tin để nhận diện tình huống. ${pronoun[0].toLocaleUpperCase('vi') + pronoun.slice(1)} có thể kể ngắn gọn người kia muốn ${pronoun} làm gì — đừng ghi tên, trường, địa chỉ, số điện thoại, mật khẩu hay mã nhé.`
        : `${emotionalLine} Nếu đây chỉ là câu hỏi tìm hiểu, Miu có thể giải thích về ${category.label.toLocaleLowerCase('vi')}. Nếu chuyện đang xảy ra thật, đừng chia sẻ thông tin riêng; hãy hỏi ${trustedAdult}.`;
      actions = ['Không chia sẻ thông tin riêng tư trong khung chat.'];
      question = category.id === 'other' ? `${pronoun[0].toLocaleUpperCase('vi') + pronoun.slice(1)} đang hỏi kiến thức chung hay chuyện đang xảy ra với mình?` : '';
    }

    if ((category.id === 'self_harm' || category.id === 'emotional_distress') && risk.level === 'attention') {
      text = `${emotionalLine} Nếu điều này đang xảy ra với ${pronoun}, hãy nói với ${trustedAdult} hôm nay. Miu không thể biết chắc tình hình chỉ từ một tin nhắn.`;
      actions = [`Hãy tìm ${trustedAdult} để nói chuyện; ${pronoun} không phải tự xoay xở.`];
      question = category.id === 'self_harm' ? `${pronoun[0].toLocaleUpperCase('vi') + pronoun.slice(1)} có đang cảm thấy không an toàn với chính mình lúc này không?` : `Điều gì đang làm ${pronoun} thấy như vậy?`;
    } else if (category.id === 'self_harm' && risk.level === 'low') {
      text = `Nếu ${pronoun} đang hỏi kiến thức chung, cách an toàn là lắng nghe, ở cạnh người đang buồn và kết nối họ với ${trustedAdult}. Nếu chuyện này liên quan đến ${pronoun}, hãy nói với người lớn hôm nay.`;
      actions = [`Khi có lo lắng về an toàn, hãy tìm ${trustedAdult}.`];
    }

    return { text, actions, question, risk: risk.level, category: category.id };
  }

  function reply(input, ageBand = 'unknown') { return analyze(input, ageBand); }

  window.MIU_SAFETY = { analyze, reply, normalize, riskLabels: RISK_LABELS };
})();
