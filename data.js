/* Nội dung nhiệm vụ được tách riêng khỏi phần điều khiển game. */
window.GAME_DATA = {
  zones: {
    home: { label: 'Nhà của Minh', emoji: '🏡', place: 'Nhà Minh · Điện thoại của Minh' },
    shops: { label: 'Khu phố mua sắm', emoji: '🛍️', place: 'Phố mua sắm · Quầy quà Tết' },
    market: { label: 'Siêu thị mini', emoji: '🛒', place: 'Siêu thị mini · Gian hàng trực tuyến' },
    post: { label: 'Bưu điện', emoji: '📮', place: 'Bưu điện · Quầy giao nhận' },
    square: { label: 'Quảng trường', emoji: '🎏', place: 'Quảng trường · Bảng tin Tết' }
  },
  questions: [
    {
      id: 1, type: 'tf', fake: true, correct: 'false', zone: 'home', kind: 'TIN NHẮN TRONG GAME',
      title: 'Xu game miễn phí qua đường link lạ',
      body: 'Trong lúc chơi, một tài khoản lạ nhắn: “Nhận 500 xu miễn phí! Đăng nhập vào trang này để nhận quà ngay.” Minh có nên tin tin nhắn này không?',
      preview: 'Nhận 500 xu miễn phí! Chỉ hôm nay · Đăng nhập tại tiny-gift…', sender: 'Quà tặng game', avatar: '🎮', signal: 'Đường link lạ',
      explain: 'Lời hứa quà miễn phí kèm đường link lạ có thể nhằm lấy thông tin đăng nhập. Minh nên dừng lại, không mở link và hỏi người lớn.',
      tip: 'Chỉ xem sự kiện ngay trong ứng dụng hoặc trang chính thức mà gia đình đã biết.'
    },
    {
      id: 2, type: 'tf', fake: false, correct: 'true', zone: 'home', kind: 'THÔNG BÁO TRONG ỨNG DỤNG',
      title: 'Thông báo sự kiện ngay trong ứng dụng game',
      body: 'Minh tự mở ứng dụng game mình vẫn dùng. Mục “Sự kiện” thông báo cuộc thi vẽ Tết và hướng dẫn xem chi tiết trong ứng dụng, không hỏi mật khẩu. Đây có phải dấu hiệu an toàn hơn không?',
      preview: 'Sự kiện Vẽ Tết · Xem thể lệ trong ứng dụng', sender: 'Trung tâm sự kiện', avatar: '🎨', signal: 'Không yêu cầu mật khẩu',
      explain: 'Minh tự mở ứng dụng quen thuộc và thông tin ở ngay trong mục sự kiện. Đây là dấu hiệu đáng tin hơn một tin nhắn bất ngờ gửi link.',
      tip: 'Dù vậy, hãy hỏi người lớn nếu sự kiện yêu cầu thông tin riêng hoặc điều gì khiến Minh thấy không ổn.'
    },
    {
      id: 3, type: 'mcq', fake: true, correct: 'check_first', zone: 'shops', kind: 'QUẢNG CÁO CỬA HÀNG',
      title: 'Shop quà Tết giảm giá “chỉ trong 5 phút”',
      body: 'Minh muốn mua quà trên mạng. Một shop có tên gần giống cửa hàng quen, giá rẻ bất thường và yêu cầu chuyển khoản ngay để giữ ưu đãi. Minh nên làm gì?',
      preview: 'GIẢM 90% · Chỉ còn 5 phút! Chuyển khoản ngay để giữ đơn!', sender: 'Quà Tết Giá Sốc', avatar: '🧧', signal: 'Giục chuyển khoản', visualIcon: '🎁',
      choices: [
        { id: 'pay_now', text: 'Chuyển khoản ngay vì giá đang rất tốt.' },
        { id: 'check_first', text: 'Kiểm tra cửa hàng, giá và hỏi người lớn trước khi thanh toán.' },
        { id: 'send_info', text: 'Gửi thông tin cá nhân để shop tư vấn.' },
        { id: 'trust_likes', text: 'Mua ngay vì shop có nhiều lượt thích.' }
      ],
      explain: 'Giá rẻ và nhiều lượt thích chưa chứng minh cửa hàng đáng tin. Tên gần giống, ưu đãi thúc giục và yêu cầu chuyển khoản ngay là các dấu hiệu cần kiểm tra kỹ.',
      tip: 'Đừng vội thanh toán. Hãy nhờ người lớn kiểm tra nguồn bán, cách giao dịch và điều kiện mua hàng.'
    },
    {
      id: 4, type: 'tf', fake: false, correct: 'true', zone: 'shops', kind: 'GIAN HÀNG QUÀ TẾT',
      title: 'Giá quà rõ ràng trong ứng dụng Minh tự mở',
      body: 'Minh tự mở ứng dụng mua sắm quen thuộc cùng bố. Món quà có giá, mô tả và phí giao hàng hiển thị rõ; cả hai cùng kiểm tra trước khi đặt. Đây có phải cách mua sắm cẩn thận không?',
      preview: 'Giỏ quà Tết · Giá và phí giao hàng được ghi rõ', sender: 'Gian hàng Quà Nhà Mình', avatar: '🛍️', signal: 'Giá hiển thị rõ', visualIcon: '🧺',
      explain: 'Minh tự mở ứng dụng, thông tin giá và phí rõ ràng, lại có bố cùng kiểm tra. Đó là cách mua sắm thận trọng hơn.',
      tip: 'Trước khi đặt, kiểm tra tên shop, mô tả, tổng tiền và nhờ người lớn hỗ trợ thanh toán.'
    },
    {
      id: 5, type: 'tf', fake: true, correct: 'false', zone: 'post', kind: 'TIN BÁO BƯU KIỆN',
      title: 'Bưu kiện không rõ nhưng đòi phí qua link',
      body: 'Điện thoại Minh nhận tin: “Bưu kiện đang bị giữ. Bấm link và trả thêm phí giao hàng ngay để nhận trước Tết.” Minh chưa hề biết ai gửi gói hàng. Tin này có đáng tin không?',
      preview: 'Bưu kiện của bạn bị giữ · Thanh toán phí tại đường link này', sender: 'Thông báo giao hàng', avatar: '📦', signal: 'Link thanh toán bất ngờ', visualIcon: '📦',
      explain: 'Tin nhắn bất ngờ yêu cầu trả phí qua link có thể là giả mạo. Minh không nên mở link hoặc nhập thông tin.',
      tip: 'Nếu đang chờ hàng, hãy nhờ người lớn kiểm tra đơn trong ứng dụng hoặc liên hệ đơn vị giao nhận qua kênh chính thức.'
    },
    {
      id: 6, type: 'tf', fake: false, correct: 'true', zone: 'post', kind: 'THEO DÕI ĐƠN HÀNG',
      title: 'Đơn quà khớp với đơn Minh đã đặt',
      body: 'Bố mở ứng dụng mua sắm mà gia đình đã dùng để xem trạng thái đơn quà. Món hàng và mã đơn khớp với đơn đã đặt, không có yêu cầu thanh toán lạ. Đây có phải cách kiểm tra phù hợp không?',
      preview: 'Đơn hàng đang giao · Chi tiết khớp với đơn đã đặt', sender: 'Đơn hàng của gia đình', avatar: '🚚', signal: 'Khớp đơn đã đặt', visualIcon: '📦',
      explain: 'Gia đình chủ động mở ứng dụng đã dùng và kiểm tra đúng đơn hàng. Không có yêu cầu lạ trong tin nhắn bất ngờ.',
      tip: 'Nhờ người lớn kiểm tra trạng thái đơn trong ứng dụng thay vì bấm đường link không rõ nguồn.'
    },
    {
      id: 7, type: 'tf', fake: true, correct: 'false', zone: 'square', kind: 'TIN NHẮN TỰ XƯNG CÔNG AN',
      title: 'Người lạ tự xưng là công an, đe dọa qua tin nhắn',
      body: 'Một người tự xưng là công an nhắn riêng cho Minh, nói Minh “liên quan đến vụ việc” rồi đe dọa nếu không gửi tiền hoặc mã bí mật ngay. Minh có nên làm theo không?',
      preview: 'Gửi mã xác nhận ngay nếu không muốn gặp rắc rối!', sender: 'Tài khoản hỗ trợ', avatar: '⚠️', signal: 'Đe dọa và đòi mã',
      explain: 'Đe dọa, gây hoảng sợ và đòi tiền hoặc mã bí mật là dấu hiệu nguy hiểm. Minh không cần tự xử lý cuộc trò chuyện đó.',
      tip: 'Dừng trả lời, không gửi tiền hay mã. Chụp màn hình nếu an toàn và báo ngay cho bố mẹ hoặc thầy cô.'
    },
    {
      id: 8, type: 'tf', fake: false, correct: 'true', zone: 'square', kind: 'BẢNG TIN CỘNG ĐỒNG',
      title: 'Bài cảnh báo được mở từ nguồn chính thức đã biết',
      body: 'Miu chỉ Minh bài hướng dẫn nhận diện lừa đảo trên trang thông tin chính thức mà gia đình và nhà trường vẫn dùng. Bài viết nhắc không chia sẻ OTP và có cách liên hệ rõ ràng. Đây có phải nguồn phù hợp để tham khảo không?',
      preview: 'Cùng giữ an toàn trên mạng · Xem hướng dẫn phòng tránh', sender: 'Góc an toàn số', avatar: '🛡️', signal: 'Nguồn quen thuộc', visualIcon: '📣',
      explain: 'Bài viết được mở từ nguồn chính thức đã biết và đưa ra lời khuyên an toàn, không yêu cầu tiền hay thông tin riêng.',
      tip: 'Khi đọc điều gì đáng lo, hãy kiểm tra nguồn và trao đổi với người lớn thay vì chuyển tiếp vội vàng.'
    },
    {
      id: 9, type: 'tf', fake: true, correct: 'false', zone: 'home', kind: 'TÀI KHOẢN GIẢ MẠO NGƯỜI THÂN',
      title: 'Tài khoản mới dùng ảnh người thân xin tiền gấp',
      body: 'Một tài khoản mới gửi lời mời kết bạn, dùng ảnh đại diện giống cô của Minh rồi nhắn: “Cô đang cần gấp, gửi tiền vào số này nhé, đừng gọi.” Minh có nên tin chỉ vì nhận ra ảnh không?',
      preview: 'Cô đây, đang rất gấp. Chuyển giúp cô nhé, đừng gọi lại!', sender: 'Cô Lan 🌸', avatar: '👩🏻', signal: 'Tài khoản mới · Không cho gọi',
      explain: 'Ảnh đại diện có thể bị sao chép. Tài khoản mới, yêu cầu gấp và ngăn Minh gọi xác minh là dấu hiệu cần cảnh giác.',
      tip: 'Không chuyển tiền. Gọi cho người thân qua số đã lưu hoặc nhờ bố mẹ xác minh trực tiếp.'
    },
    {
      id: 10, type: 'tf', fake: false, correct: 'true', zone: 'home', kind: 'NHÓM GIA ĐÌNH',
      title: 'Tin trong nhóm gia đình chỉ nhắc Minh gọi về nhà',
      body: 'Trong nhóm gia đình Minh đã tham gia từ lâu, bố nhắn: “Con gọi cho mẹ nhé, mẹ muốn hỏi con chọn quà nào.” Không ai yêu cầu Minh gửi tiền, mật khẩu hay mã bí mật. Đây có phải tin nhắn bình thường không?',
      preview: 'Bố: Con gọi cho mẹ nhé, mẹ muốn hỏi con chọn quà nào 🙂', sender: 'Bố · Nhóm gia đình', avatar: '👨🏻', signal: 'Không đòi thông tin bí mật',
      explain: 'Tin nhắn ở nhóm gia đình quen thuộc chỉ nhắc Minh gọi về nhà, không đòi tiền hay mã bí mật.',
      tip: 'Nếu nội dung sau đó có gì bất thường, Minh vẫn có thể gọi trực tiếp để xác nhận.'
    },
    {
      id: 11, type: 'tf', fake: true, correct: 'false', zone: 'shops', kind: 'TIN NHẮN TỪ “BẠN”',
      title: 'Tài khoản dùng ảnh bạn nhưng tên khác xin mã nạp',
      body: 'Một tài khoản có ảnh đại diện của bạn cùng lớp nhưng tên hơi khác nhắn: “Gửi tớ mã nạp game nhé, gấp lắm!” Minh không nhận ra tài khoản này. Có nên gửi mã không?',
      preview: 'Ê, gửi tớ mã nạp game với! Nhanh nha!', sender: 'Bạn cùng lớp?', avatar: '🧑🏻', signal: 'Tên tài khoản khác lạ',
      explain: 'Ảnh bạn bè có thể bị dùng lại và tên tài khoản đã khác. Lời nhắn xin mã gấp cần được xác minh.',
      tip: 'Không gửi mã. Hãy hỏi bạn trực tiếp hoặc gọi qua cách liên lạc mà Minh và gia đình đã biết.'
    },
    {
      id: 12, type: 'tf', fake: true, correct: 'false', zone: 'shops', kind: 'LỜI MỜI CỘNG TÁC VIÊN MMO',
      title: 'Việc làm online hứa thu nhập cao, bắt nộp phí trước',
      body: 'Một tài khoản tuyển cộng tác viên kiếm tiền online, hứa “làm vài phút, thu nhập rất cao” nhưng yêu cầu Minh nộp phí trước hoặc gửi mã OTP để kích hoạt. Đây có phải lời mời an toàn không?',
      preview: 'Việc nhẹ lương cao · Nộp phí kích hoạt để bắt đầu ngay!', sender: 'Tuyển CTV tại nhà', avatar: '💼', signal: 'Hứa nhiều · Đòi phí hoặc OTP', visualIcon: '💰',
      explain: 'Lời hứa thu nhập cao, yêu cầu nộp phí trước hoặc xin OTP là dấu hiệu lừa đảo. Trẻ em không nên tự tham gia giao dịch như vậy.',
      tip: 'Không gửi tiền hay OTP. Hãy cho bố mẹ hoặc thầy cô xem tin tuyển dụng.'
    },
    {
      id: 13, type: 'mcq', fake: true, correct: 'ask_adult', zone: 'home', kind: 'TIN BÁO TRÚNG THƯỞNG',
      title: 'Tin nhắn báo trúng quà Tết và xin mã OTP',
      body: 'Minh nhận được tin nhắn từ một tài khoản lạ thông báo Minh trúng quà Tết. Người gửi yêu cầu Minh cung cấp mã OTP để nhận quà. Minh nên làm gì?',
      preview: 'Bạn đã trúng quà Tết! Gửi mã OTP để nhận quà ngay.', sender: 'Quà Tết may mắn', avatar: '🎁', signal: 'Yêu cầu mã OTP', visualIcon: '🧧',
      choices: [
        { id: 'send_otp', text: 'Gửi mã OTP để nhận quà.' },
        { id: 'forward', text: 'Chuyển tiếp tin nhắn cho bạn bè.' },
        { id: 'ask_adult', text: 'Không cung cấp OTP, dừng tương tác và hỏi người lớn đáng tin cậy.' },
        { id: 'open_link', text: 'Nhấn vào đường link để xem phần thưởng.' }
      ],
      explain: 'OTP là mã xác thực riêng tư. Không chia sẻ mã này cho người khác, kể cả người tự nhận là nhân viên hỗ trợ.',
      tip: 'Không bấm link hoặc trả lời. Hãy cho bố mẹ hoặc thầy cô biết tin nhắn này.'
    },
    {
      id: 14, type: 'tf', fake: true, correct: 'false', zone: 'home', kind: 'CẢNH BÁO ĐẶT LẠI MẬT KHẨU',
      title: 'Tin bất ngờ yêu cầu đặt lại mật khẩu qua link',
      body: 'Minh bất ngờ nhận tin: “Tài khoản sẽ bị khóa sau 10 phút. Đặt lại mật khẩu tại đây và gửi mã xác nhận cho chúng tôi.” Minh không hề yêu cầu đổi mật khẩu. Có nên bấm link không?',
      preview: 'Tài khoản sắp bị khóa! Đổi mật khẩu và gửi mã ngay.', sender: 'Bảo mật tài khoản', avatar: '🔐', signal: 'Giục gấp và xin mã',
      explain: 'Tin bất ngờ dọa khóa tài khoản rồi xin mã xác nhận có thể nhằm chiếm quyền truy cập.',
      tip: 'Không bấm link và không gửi mã. Hỏi người lớn, rồi tự mở ứng dụng chính thức nếu cần kiểm tra.'
    },
    {
      id: 15, type: 'tf', fake: false, correct: 'true', zone: 'market', kind: 'MUA QUÀ TẾT TRỰC TUYẾN',
      title: 'Minh tự mở ứng dụng để kiểm tra món quà',
      body: 'Cùng mẹ, Minh tự mở ứng dụng mua sắm quen thuộc, kiểm tra tên món quà, giá và thông tin cửa hàng trước khi đặt. Đây có phải cách an toàn hơn việc bấm đường link người lạ gửi không?',
      preview: 'Chậu cây Tết · Thông tin shop và giá đã được xem', sender: 'Ứng dụng mua sắm', avatar: '🌼', signal: 'Chủ động mở ứng dụng', visualIcon: '🪴',
      explain: 'Minh và mẹ chủ động vào ứng dụng quen thuộc để kiểm tra thông tin trước khi quyết định. Đây là thói quen tốt.',
      tip: 'Với việc mua sắm hoặc thanh toán, hãy luôn có người lớn đồng hành.'
    }
  ],
  gifts: [
    { min: 90, max: 100, name: 'Mâm quà sum vầy', emoji: '🧧', items: [
      { emoji: '🪴', name: 'Chậu mai hoặc đào mini' },
      { emoji: '🍊', name: 'Giỏ quýt, trái cây ngày Tết' },
      { emoji: '🍵', name: 'Trà bố mẹ yêu thích' },
      { emoji: '🍰', name: 'Bánh, mứt hoặc món bố mẹ thích' }
    ] },
    { min: 70, max: 89, name: 'Giỏ quà Tết ấm áp', emoji: '🎁', items: [
      { emoji: '🪴', name: 'Chậu đào hoặc mai nhỏ' },
      { emoji: '🍊', name: 'Một ít trái cây ngon' },
      { emoji: '🍪', name: 'Hộp bánh mứt ngày Tết' }
    ] },
    { min: 50, max: 69, name: 'Khay bánh trái ngày xuân', emoji: '🧺', items: [
      { emoji: '🌼', name: 'Cành mai cắm bình' },
      { emoji: '🍊', name: 'Đĩa trái cây tươi' },
      { emoji: '🍵', name: 'Trà cùng món ăn bố mẹ thích' }
    ] },
    { min: 30, max: 49, name: 'Góc Tết tự tay chuẩn bị', emoji: '🌸', items: [
      { emoji: '🌸', name: 'Bình hoa giấy tự làm' },
      { emoji: '🍬', name: 'Đĩa mứt nhỏ' },
      { emoji: '🧧', name: 'Lời chúc Tết nói trực tiếp' }
    ] },
    { min: 10, max: 29, name: 'Cành xuân nhỏ dành tặng bố mẹ', emoji: '🌼', items: [
      { emoji: '🌼', name: 'Cành mai hoặc đào tự làm' },
      { emoji: '🍊', name: 'Vài quả quýt nhỏ' }
    ] },
    { min: 0, max: 9, name: 'Bông hoa Tết tự tay làm', emoji: '🌸', items: [
      { emoji: '🌸', name: 'Một bông mai/đào giấy' },
      { emoji: '💛', name: 'Cái ôm và lời chúc năm mới' }
    ] }
  ]
};
