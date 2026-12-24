# Landmarks picked by hand on Koba's photos (pixels of photos/koba/*.jpg). R/L = Koba's own right/left. Same names as in ../landmarks.py
# E=eye corner (O outer, I inner), N=nose leather (R,L sides, T top centre, B bottom centre, F front tip), M=mouth corner, LC=lip line centre, EI/EO = ear base inner/outer junction
PH = {
 'profR': dict(size=(2196,1653), f=1720, fs=0.06, p=dict(RO=(1320,741),RI=(1372,730),NR=(1562,858),NT=(1602,806),NF=(1624,845),NB=(1590,882),MR=(1330,893),LC=(1572,893))),
 'lick': dict(size=(1245,1653), f=1290, fs=0.06, p=dict(RO=(499,610),RI=(595,674),LI=(855,692),LO=(947,637),NR=(590,1108),NL=(783,1108),NT=(712,1118),EIR=(583,320),EIL=(938,345),EOR=(395,540),EOL=(1088,575))),
 'smile': dict(size=(1245,1653), f=1290, fs=0.06, p=dict(LO=(552,372),LI=(458,355),NL=(122,452),NF=(2,408),NB=(62,493),NT=(78,370),EIL=(850,310),EOL=(890,575))),
 'front34': dict(size=(1245,1653), f=1290, fs=0.06, p=dict(RO=(362,823),RI=(406,870),LI=(561,882),LO=(636,852),NR=(358,1180),NL=(474,1165),NT=(418,1156),NB=(425,1228),EIR=(448,580),EIL=(655,600),EOR=(335,735),EOL=(800,770))),
 'lying': dict(size=(1245,1653), f=2600, fs=0.6, p=dict(RO=(540,756),RI=(569,769),LI=(640,754),LO=(673,741),NR=(595,845),NL=(640,845),NT=(617,830),NB=(617,871),LC=(617,880),EIR=(543,675),EIL=(647,662),EOR=(480,757),EOL=(728,735))),
 'leaves': dict(size=(1245,1653), f=4000, fs=0.6, p=dict(RO=(486,812),RI=(514,820),LI=(553,809),LO=(579,793),NR=(529,872),NL=(560,870),NT=(545,864),NB=(545,891),LC=(543,898),EIR=(492,735),EIL=(557,738),EOR=(455,797),EOL=(618,773))),
 'profL': dict(size=(1245,1653), f=1290, fs=0.06, p=dict(LO=(554,820),LI=(505,837),NL=(399,973),NF=(355,958),NB=(390,990),NT=(376,942),ML=(580,956),EIL=(700,625),EOL=(795,830))),
 'front_above': dict(size=(1245,1653), f=1290, fs=0.06, p=dict(RO=(872,848),RI=(932,888),LI=(1056,893),LO=(1101,835),NR=(976,1098),NL=(1060,1096),NT=(1030,1100),NB=(1022,1147),EIR=(884,635),EIL=(1085,582),EOR=(770,748),EOL=(1163,738))),
 'left_above': dict(size=(1245,1653), f=1290, fs=0.06, p=dict(LO=(305,867),LI=(279,850),NL=(196,934),NF=(163,935),NB=(189,953),NT=(174,918),EIL=(388,722),EOL=(446,862))),
 # the two photos that show jaw and throat free (faces of people are left out of the copies in photos/koba)
 'selfie': dict(size=(1239,1653), f=1130, fs=0.10, p=dict(RO=(449,790),RI=(500,762),NR=(652,848),NT=(672,822),NF=(701,845),NB=(662,884),MR=(462,872),EIR=(303,700),EOR=(245,865))),
 'lookup': dict(size=(1245,1653), f=1290, fs=0.06, p=dict(RO=(522,992),RI=(537,953),NR=(612,868),NT=(608,838),NF=(642,840),NB=(641,868),EIR=(432,1052),EOR=(522,1125))),
}
