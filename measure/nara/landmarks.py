# Landmarks picked by hand on Nara's photographs (pixels of the original pictures, enlarged with crop.py). R/L = her own right/left.
# E.. = corners of the eyes (O outer, I inner canthus, where the lids meet, without the dark tear corner), H = nostrils, NR/NL = widest places of the nose leather,
# NT = back edge of the leather on top, NB = its lowest point in the middle, NF = its front tip, LC = edge of the upper lip in the middle, MR/ML = corners of the mouth,
# EIR/EIL = where the front edge of the ear meets the head, TR/TL = tips of the ears (not used for the cameras: she moves them)
PH = {
 # the four sharp ones: a camera with a longer lens; focal length left free
 'smile_front': dict(size=(2481,1653), f=6000, fs=0.35, open=True, p=dict(RO=(1160,646),RI=(1238,648),LI=(1436,651),LO=(1511,625),NR=(1268,832),NL=(1406,826),NT=(1342,784),NB=(1341,898),EIR=(1100,455),EIL=(1562,445),TR=(935,318),TL=(1712,263))),
 'macro_front': dict(size=(2481,1653), f=6000, fs=0.35, p=dict(RO=(852,748),RI=(1033,790),LI=(1453,797),LO=(1620,733),NR=(1077,1332),NL=(1382,1338),NB=(1226,1482),HR=(1155,1406),HL=(1297,1406),LC=(1232,1545))),
 'macro_34': dict(size=(2481,1653), f=6000, fs=0.35, p=dict(RO=(688,712),RI=(845,765),LI=(1263,772),LO=(1446,723),NR=(793,1440),NL=(1101,1392),HR=(845,1490),HL=(1003,1484),LC=(1010,1592))),
 'macro_left': dict(size=(2481,1653), f=6000, fs=0.35, p=dict(LO=(953,736),LI=(809,788),NL=(520,1264),NF=(360,1287),NB=(481,1385))),
 # phone photographs, about 0.78 x the long side
 'in_arms_front': dict(size=(2196,1653), f=1720, fs=0.10, p=dict(RO=(1213,979),RI=(1312,993),LI=(1440,980),NR=(1397,1198),NB=(1456,1257),HR=(1452,1231))),
 'in_arms_34': dict(size=(1245,1653), f=1290, fs=0.10, p=dict(RO=(670,806),RI=(721,806),NR=(821,871),NB=(857,899),HR=(860,879),NF=(888,880),MR=(743,919))),
 'bed_curled': dict(size=(1245,1653), f=1290, fs=0.10, p=dict(RO=(704,866),RI=(757,865),LI=(803,845),NR=(824,950),NF=(877,946),NB=(846,972),HR=(851,958),EIR=(636,745))),
 'sit_mexican_rug': dict(size=(1239,1653), f=1290, fs=0.10, p=dict(RO=(686,610),RI=(750,613),LI=(827,596),NR=(836,708),NF=(901,707),NB=(867,740),HR=(868,722),MR=(738,733),EIR=(604,477),EIL=(765,440))),
 'sit_plants': dict(size=(1245,1653), f=1290, fs=0.10, p=dict(RO=(697.5,1032),RI=(712.5,1035),LI=(740,1040),LO=(759.5,1036),NR=(708,1081),NL=(731,1082),NB=(719,1091),LC=(721,1097),EIR=(710,980),EIL=(756,980),TR=(671,931),TL=(794,936))),
 'profile_right_backlit': dict(size=(1239,1653), f=1130, fs=0.15, open=True, p=dict(RO=(598,1020),RI=(681,985),NR=(946,1025),NF=(1014,1010),NB=(988,1052),HR=(972,1040))),
 'couch_sleep_right': dict(size=(2205,1653), f=1720, fs=0.10, p=dict(RO=(1337,819),RI=(1373,811),NR=(1541,864),NF=(1583,860),NB=(1572,884),HR=(1561,877),MR=(1391,977),LC=(1527,953))),
 'video_52': dict(size=(2160,3840), f=3300, fs=0.30, open=True, p=dict(RO=(1861,1522),RI=(1903,1509),NR=(2050,1530),NF=(2087,1530),NB=(2073,1555))), # the video at 5.2 s, from the picture itself, not in the repository
 'window_left': dict(size=(2196,1653), f=1720, fs=0.10, p=dict(LO=(614,519),NF=(460,608),NB=(466,621))),
}
