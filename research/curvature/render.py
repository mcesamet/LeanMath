"""Rebuild curvature.pdf with ReportLab and STIX math. All figures are generated here."""
from pathlib import Path
from math import log
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph
import matplotlib as mpl
from matplotlib.mathtext import MathTextParser
from matplotlib.font_manager import FontProperties

mpl.rcParams["mathtext.fontset"] = "stix"
fonts = Path(mpl.get_data_path()) / "fonts" / "ttf"
for f in fonts.glob("*.ttf"):
    if f.name.startswith(("STIX", "DejaVuSans")):
        pdfmetrics.registerFont(TTFont(f.stem, str(f)))
roman, bold, italic = "STIXGeneral", "STIXGeneralBol", "STIXGeneralItalic"
sans, black, mono = "DejaVuSans", "DejaVuSans-Bold", "DejaVuSansMono"
pdfmetrics.registerFontFamily(roman,normal=roman,bold=bold,italic=italic,boldItalic="STIXGeneralBolIta")
W,H = A4
M = 67
width = W-2*M
file = Path(__file__).with_name("curvature.pdf")
c=Canvas(str(file),pagesize=A4,invariant=1)
c.setTitle("Certifying a non-Gaussian quantum profile from moment curvature")
c.setAuthor("LeanMath project | AI-assisted research draft")
c.setSubject("A calibrated virial identity, exact rigidity, and a finite-window instability bound")
ink, gray, light = "#151719","#51545A","#BFC1C6"
parser=MathTextParser("path")
num=0
def text(x,y,s,font=roman,size=11,color=ink,align="left"):
    c.setFillColor(HexColor(color))
    c.setFont(font,size)
    {"left":c.drawString,"right":c.drawRightString,"center":c.drawCentredString}[align](x,y,s)
def rule(y,th=.5):
    c.setStrokeColor(HexColor(light));c.setLineWidth(th);c.line(M,y,W-M,y)
def page(title):
    global y,num
    if num:
        assert y > 54, (num, y)
        print(num,round(y))
        c.showPage()
    num+=1
    c.bookmarkPage(str(num));c.addOutlineEntry(title,str(num))
    text(M,H-39,"L E A N M A T H    /    MATHEMATICAL PHYSICS",black,7.5)
    text(W-M,H-39,"RESEARCH DRAFT     •     01",sans,7.5,gray,"right")
    rule(H-49)
    rule(47)
    text(M,31,"Moment curvature and quantum profiles",italic,9.5,gray)
    text(W-M,31,str(num).zfill(2),black,8,ink,"right")
    y=H-73
    if num>1:
        text(M,y-14,title,bold,20)
        y-=34
def heading(s):
    global y
    y-=6
    text(M,y-11,s,bold,13.3)
    y-=20
def p(s,size=11.6,leading=15.1,after=8,indent=0):
    global y
    style=ParagraphStyle("body",fontName=roman,fontSize=size,leading=leading,
        textColor=HexColor(ink),alignment=0,spaceAfter=0,allowWidows=0)
    q=Paragraph(s.replace("ᵢ","<sub>i</sub>"),style)
    _,h=q.wrap(width-2*indent,780)
    y-=h;q.drawOn(c,M+indent,y);y-=after
def eq(s,n="",size=13):
    global y
    data=parser.parse("$"+s+"$",dpi=72,prop=FontProperties(size=size))
    if data.width>width-47:
        if size<10: raise ValueError(s)
        return eq(s,n,size-.5)
    y-=4
    left=(W-data.width)/2
    base=y-data.height+data.depth
    c.setFillColor(HexColor(ink))
    for font,sz,ch,_,x0,y0 in data.glyphs:
        name=Path(font.fname).stem
        assert ch in pdfmetrics.getFont(name).face.charToGlyph,(name,ch)
        c.setFont(name,sz);c.drawString(left+x0,base+y0,chr(ch))
    for x0,y0,w,h in data.rects:c.rect(left+x0,base+y0,w,h,stroke=0,fill=1)
    if n: text(W-M,y-data.height/2-3,"("+str(n)+")",roman,10,gray,"right")
    y-=data.height+12
def code(s):
    global y
    text(M,y-8,s,mono,8.1,gray)
    y-=18

page("Abstract and main result")
text(M,y-23,"Certifying a non-Gaussian quantum",bold,26)
text(M,y-54,"profile from moment curvature",bold,26)
y-=81
text(M,y,"An exact threshold and its failure at finite precision",italic,15)
y-=25
text(M,y,"LeanMath project    /    AI-assisted manuscript    /    Not peer reviewed",sans,8.8,gray)
y-=24
rule(y);y-=16
p("<b>Abstract.</b> We ask when a single scalar obtained from the acceleration of a position density can certify a prescribed quantum profile. In one spatial dimension we combine momentum balance with a first-order factorization and retain the endpoint flux. We choose a smooth potential for which the position-dependent weight becomes constant. For a normalized finite ensemble satisfying the stated regularity and tail conditions, the limiting curvature is at least four in dimensionless units. Equality holds exactly when each occupied channel is proportional to the same rational profile. The result is unstable. We exhibit odd trial amplitudes orthogonal to that profile with relative squared residual at most 99/L² on every symmetric window of half-width at least L. We also quantify the local kinetic cost of unresolved channel velocities in arbitrary finite dimension. The principal identities and inequalities are machine-checked in Lean 4.",11.4,14.8,13,9)
rule(y);y-=14
heading("1    The inverse question")
p("A density snapshot omits the phase of a wave. Reconstructing an unknown state from position data is a longstanding inverse problem [1]. We ask a narrower question. Can we choose a potential so that one scalar decides whether a preparation occupies a specified ray?")
p("Our example uses the target amplitude R and the test potential V below. The target is imposed at the time of the test. It need not be an eigenfunction of the test Hamiltonian.")
eq(r"R(x)=\frac{1}{1+x^2},\qquad V(x)=\frac{4}{1+x^2}-\log(1+x^2).",1)
p("Let ρ be the total density at unit mass and use ℏ = m = 1. At the test instant write C for the full-line limit of the integral of x²ρ<sub>tt</sub>. Under the conditions of Theorem 2,")
eq(r"C=4\quad\Longleftrightarrow\quad \psi_i(x)=c_i R(x)\quad\mathrm{for\ every\ channel}\ i.",2)
p("The equality is exact. Section 5 proves why a tolerance on the associated quadratic form cannot by itself certify even a nonzero overlap. The distinction matters for any proposed measurement.")
p("<b>Keywords</b>   quantum state certification · virial identity · kinetic energy · formal verification",10.5,13)

page("2    What the kinetic constraint actually requires")
p("Let ψᵢ be scalar amplitudes of a finite channel resolution. Absorb the square roots of any statistical weights into the amplitudes. Orthogonal channels or an incoherent ensemble permit addition of densities and currents. Coherent superpositions require interference terms. We use the conventional Schrödinger current with no vector potential.")
eq(r"\rho_i=|\psi_i|^2,\qquad g_i=\mathrm{Re}(\bar\psi_i\nabla\psi_i),\qquad j_i=\mathrm{Im}(\bar\psi_i\nabla\psi_i).",3)
p("Take vᵢ = jᵢ/ρᵢ at positive density. This is a physical specification of the channel velocity [2]. Set vᵢ = 0 at a node. A two-dimensional real inner-product identity in each derivative direction k gives")
eq(r"g_{ik}^2+j_{ik}^2=\rho_i|\partial_k\psi_i|^2,\quad \sum_i\rho_i|v_i|^2\leq\sum_i|\nabla\psi_i|^2.",4)
p("The right side is twice the positive kinetic energy density of the <i>resolved</i> preparation. Equation (4) derives a bound without assuming it for the velocities. Its hypotheses matter. Two arbitrary velocities m ± b have mean m for every b and unbounded mean square as |b| grows.")
heading("Proposition 1    A sharp bound on velocity spread")
p("Let a scalar reference ψ have ρ &gt; 0 at the point. Require that its density, density gradient and current equal the corresponding channel sums. Denote its guidance velocity by v. Then")
eq(r"\sum_i \rho_i|v_i-v|^2\leq\sum_i|\nabla\psi_i|^2-|\nabla\psi|^2.",5)
p("<i>Proof.</i> Put a = g/ρ. Expand the sum below and substitute the three matching conditions. Applying (4) to the reference removes the reference term.")
eq(r"\sum_i|\nabla\psi_i-(a+iv)\psi_i|^2=\sum_i|\nabla\psi_i|^2-|\nabla\psi|^2.",6)
p("At an occupied channel the summand is ρᵢ times the sum of |gᵢ/ρᵢ − a|² and |vᵢ − v|². At an empty channel the right side of the individual lower bound is zero. Dropping nonnegative terms proves (5). Equal unit amplitudes with derivatives ±ik and a constant reference of amplitude √2 give equality with both sides 2k². Thus the coefficient one is optimal. ■")
p("If the resolved energy is no larger than the scalar energy, every occupied velocity equals v. This conclusion requires the stated matching and energy hypotheses. Section 6 compares it to a speed cap in an oscillator.")
heading("Scope")
p("This pointwise argument works in any finite dimension. Related decompositions occur in estimation theory, intrinsic kinetic tensors and exact factorization [3–5]. The choice of guidance law remains a physical input.")
code("LeanMath.Channels  /  directional · bound · gap · spread · rigidity · sharp · mean_alone")

page("3    From Schrödinger evolution to a local identity")
p("In one dimension write ψ = u + iv for one channel. From now on j denotes scalar current and primes denote spatial derivatives. Let V be real and continuously differentiable. The dynamics for each channel are")
eq(r"i\partial_t\psi=-\frac{1}{2}\partial_x^2\psi +V\psi,\qquad \rho=|\psi|^2,\qquad j=uv'-vu'.",7)
p("Use classical solutions with three spatial derivatives, the stated time derivatives and commuting mixed derivatives for ψ and j. In particular j<sub>t</sub> is spatially differentiable, and differentiating j′ in time gives its derivative. These hypotheses, spelled out in Virial.Solution, avoid an implicit swap of derivatives. We assume continuous ρ<sub>tt</sub> at the test time when integrating.")
heading("Local momentum balance")
p("Set K = |ψ′|². Substituting u<sub>t</sub> = −v″/2 + Vv and v<sub>t</sub> = u″/2 − Vu gives the continuity equation and a standard form of the one-dimensional momentum equation [6].")
eq(r"\rho_t=-j',\qquad j_t=-T'-V'\rho,\qquad T=K-\frac{\rho''}{4}.",8)
p("Indeed, writing Hf = −f″/2 + Vf, the derivative of the current is (Hv)v′ − u(Hu)′ + (Hu)u′ − v(Hv)′. The terms proportional to V cancel. The kinetic terms give −T′, since T = (K − uu″ − vv″)/2 by direct differentiation.")
heading("Theorem 1    A corrected finite-window identity")
p("Choose a strictly positive profile R with continuously differentiable logarithmic derivative A = R′/R. Define a weight W, an endpoint expression B and a squared residual F.")
eq(r"W=xV'+A'+A^2,\quad B=\frac{x^2}{2}j_t+xT+\frac{\rho'}{4}-A\rho,\quad F=|\psi'-A\psi|^2.",9,12.1)
p("On every finite interval [a,b], the following identity holds at the fixed test time.")
eq(r"\int_a^b F\,dx=\int_a^b\left(\frac{x^2}{2}\rho_{tt}+W\rho\right)dx+B(b)-B(a).",10)
p("<i>Proof.</i> Differentiate B. The two terms xj<sub>t</sub> and xT′ combine into −xV′ρ. The other derivative containing j<sub>t</sub> gives −x²ρ<sub>tt</sub>/2. Since T + ρ″/4 = K, we obtain")
eq(r"B'=K-A\rho'-A'\rho-xV'\rho-\frac{x^2}{2}\rho_{tt}=F-W\rho-\frac{x^2}{2}\rho_{tt}.")
p("The last step uses F = K − Aρ′ + A²ρ. Integration proves (10). ■")
p("All quantities on the right add over channels. The stress and current rate in B are additional boundary information. Interior density data alone do not provide that correction.")
code("LeanMath.Virial  /  continuity · momentum · acceleration · local_balance · physical_window")

page("4    Designing the readout")
p("The factorization in (10) is a local ground-state transform [7]. A useful freedom remains. The potential V governing the observation can be chosen independently of the profile R being tested. To eliminate the need to measure a separate position-dependent weight, set W to a constant κ.")
eq(r"xV'(x)=\kappa-\frac{R''(x)}{R(x)}.",11)
p("For a regular potential at the origin one needs κ = R″(0)/R(0). A continuous extension of the quotient on the right after division by x suffices to define V′. This design rule is subject to regularity, boundary and physical implementation constraints.")
heading("A rational target")
p("For (1) we have A = −2x/(1+x²). Its Riccati expression and the force term are")
eq(r"A'+A^2=\frac{6x^2-2}{(1+x^2)^2},\qquad xV'=-\frac{2x^2(5+x^2)}{(1+x^2)^2}.",12)
p("Their sum is −2. This smooth potential tends to minus infinity logarithmically. It is an ideal test Hamiltonian. We make no assumption that a laboratory can realize it on an unbounded domain.")
heading("Theorem 2    An exact calibration")
p("Let a finite collection of channels obey (7) with the common potential (1). At the test instant define C<sub>L</sub> as the integral of x²ρ<sub>tt</sub> over [−L,L], M<sub>L</sub> as the mass there, and E<sub>L</sub> as the total endpoint correction from (10), using channel sums throughout. Assume M<sub>L</sub> → 1 and E<sub>L</sub> → 0 as L → ∞. Then")
eq(r"\lim_{L\to\infty} C_L=4\quad\Longleftrightarrow\quad \forall i\ \exists c_i\in\mathbb{C},\quad\psi_i=c_i R.",13)
p("If the limit C exists and is finite, C ≥ 4.")
p("<i>Proof.</i> Equations (10) and (12) yield a nonnegative quantity that increases with the window.")
eq(r"D_L=\frac{1}{2}C_L-2M_L+E_L=\sum_i\int_{-L}^L|\psi_i'-A\psi_i|^2\,dx.",14)
p("If C<sub>L</sub> → 4, then D<sub>L</sub> → 0. Any nonzero residual at even one point would, by continuity, give a positive lower bound on every sufficiently large window. Hence (ψᵢ/R)′ = 0 everywhere for each i. Conversely, proportionality makes every D<sub>L</sub> zero, giving the limit. Nonnegativity proves the lower bound. ■")
p("The proof is conditional on the solution class. It does not construct a global propagator. Identifying C with the second time derivative of the full second moment additionally requires differentiation under the integral sign.")
code("LeanMath.Readout  /  certify · calibration · calibrated_score · readout_iff · lower_bound")

page("5    Why finite precision changes the conclusion")
p("Energy-based certification commonly uses a spectral gap to turn an energy error into a fidelity guarantee [8]. For this reference the quadratic form in (14) admits an explicit family of near-minimizers with exactly zero overlap.")
heading("Theorem 3    A uniform finite-window obstruction")
p("For L &gt; 0 define the real odd trial amplitude f<sub>L</sub>. On any symmetric window with half-width B ≥ L it has positive squared norm and zero inner product with R. Moreover,")
eq(r"f_L(x)=\frac{x}{(1+x^2/L^2)^2},\quad \frac{\int_{-B}^{B}|f_L'-Af_L|^2\,dx}{\int_{-B}^{B}|f_L|^2\,dx}\leq\frac{99}{L^2}.",15)
p("<i>Proof.</i> Orthogonality follows by parity. Put y = x²/L². Direct differentiation gives")
eq(r"f_L'-Af_L=\frac{1}{(1+y)^2}\left(1-\frac{4y}{1+y}+\frac{2x^2}{1+x^2}\right).",16)
p("The parentheses lie between −3 and 3. To control the quotient uniformly in B, introduce")
eq(r"G(x)=\frac{x(1-y)}{(1+y)^4},\qquad G'(x)=\frac{1-10y+5y^2}{(1+y)^5}.")
p("The key majorization reduces to a polynomial square.")
eq(r"G'+\frac{11}{L^2}f_L^2-\frac{1}{(1+y)^4}=\frac{16y^2}{(1+y)^5}\geq 0.",17)
p("Equations (16) and (17) bound the numerator by 9[G(B) − G(−B)] plus 99/L² times the denominator. Since B ≥ L, oddness and G(B) ≤ 0 remove the endpoint term. The denominator is positive since the packet is continuous and nonzero at B. ■")
heading("Interpretation of the bound")
p("The number 99 is sufficient. We claim no optimality for it. For example L = 100 gives a ratio at most 0.0099 on every symmetric window of half-width at least 100, while the overlap remains exactly zero. Increasing L defeats every fixed positive tolerance.")
p("On the line, f<sub>L</sub> decays as 1/|x|³ and the residual as 1/|x|<super>4</super> for fixed L. The full-line quadratic-form conclusion follows by taking limits. This last integrability observation is analytic. The Lean statement gives the stronger uniform estimate on the indicated finite windows.")
p("The family consists of test amplitudes. Applying (14) to them as time slices requires the solution and boundary hypotheses of Theorem 2. The result does not simulate instruments, sampling noise or preparation error.")
code("LeanMath.Instability  /  derivative · auxiliary · point_bound · orthogonal · ratio · arbitrarily_small")

page("6    What the certificate distinguishes")
def line(x1,y1,x2,y2,col=light,lw=.55):
    c.setStrokeColor(HexColor(col));c.setLineWidth(lw);c.line(x1,y1,x2,y2)
def plot(fn,x0,y0,xx,yy,dashed=False):
    a,b=xx;lo,hi=yy
    c.saveState();c.setDash([4,2] if dashed else [])
    pen=c.beginPath()
    for i in range(401):
        t=a+(b-a)*i/400
        (pen.moveTo if i==0 else pen.lineTo)(x0+180*i/400,y0+126*(fn(t)-lo)/(hi-lo))
    c.setStrokeColor(HexColor(gray if dashed else ink));c.setLineWidth(1.5)
    c.drawPath(pen);c.restoreState()
xA,xB,y0=M+24,M+width-186,y-162
for x,lab in [(xA,"A    Signed amplitudes"),(xB,"B    Guaranteed upper bound")]:
    text(x,y-9,lab,black,8.5)
    line(x,y0,x,y0+126)
    for i in range(5):line(x,y0+i*31.5,x+180,y0+i*31.5)
for v in [-1,0,1]:text(xA-5,y0+63+v*52.5-3,str(v),sans,7,gray,"right")
for i,v in enumerate([-6,-3,0,3,6]):text(xA+45*i,y0-12,str(v),sans,7,gray,"center")
line(xA+90,y0,xA+90,y0+126)
line(xA,y0+63,xA+180,y0+63,gray)
plot(lambda x:1/(1+x*x),xA,y0,(-6,6),(-1.2,1.2))
plot(lambda x:x/(1+x*x/9)**2,xA,y0,(-6,6),(-1.2,1.2),True)
for i,s in enumerate(["0.0001","0.001","0.01","0.1","1"]):
    text(xB-5,y0+i*31.5-3,s,sans,7,gray,"right")
for i,s in enumerate(["10","30","100","300","1000"]):
    text(xB+90*(log(int(s),10)-1),y0-12,s,sans,7,gray,"center")
plot(lambda u:log(99,10)-2*u,xB,y0,(1,3),(-4,0))
for x,s in [(xA,"position x"),(xB,"scale L  ·  log axes")]:
    text(x+90,y0-26,s,sans,8,gray,"center")
y=y0-39
p("<b>Figure 1.</b> Left, the even reference R (solid) and the odd trial packet at L = 3 (dashed), drawn before normalization. The signed overlap cancels. Right, the analytic upper bound 99/L² from (15). Both panels show analytic functions evaluated directly.",10.4,13.1,10)
heading("A counterexample with free evolution")
p("Under the matching conditions of Proposition 1, expand the velocity variance and use (4). The proposed scalar cap holds exactly under the following condition at positive reference density.")
eq(r"\sum_i\rho_i|v_i|^2\leq|\nabla\psi|^2\quad\Longleftrightarrow\quad \sum_i\rho_i|v_i-v|^2\leq\frac{|\nabla\rho|^2}{4\rho}.",18)
p("On a periodic interval of length 2π, compare two incoherent channels with a scalar reference.")
eq(r"\psi_{\pm}(t,x)=\frac{e^{i(\pm x-t/2)}}{\sqrt{4\pi}},\qquad\psi_0(t,x)=\frac{1}{\sqrt{2\pi}}.",19)
p("All three solve the free Schrödinger equation. Both preparations have unit mass, constant density 1/(2π) and zero total current for all time. The channel velocities are ±1. Their mean squared speed is one, while the scalar cap is zero. The extra energy exactly accounts for the spread in (5). Measuring kinetic energy distinguishes these preparations.")
code("LeanMath.Channels  /  scalar_cap_iff · mode_free · ring_period · ring_counterexample")
heading("Recovering a profile versus recovering a history")
p("A single ray in Theorem 2 leaves the initial configuration unspecified. Even matching a density and current history can miss an energy difference, as (19) shows. In the separate oscillator study, the kinematic two-branch ambiguity under the scalar cap disappears on a density-maximum ring when observations leave a time gap. That result assumes the cap. Alternative guidance laws require separate physical analysis [9].")
p("A stable profile test would also need a lower bound on excess cost away from the target. Confinement or uniform tail bounds may help, subject to the endpoint terms in (10).")

page("7    Verification record and bibliography")
p("<b>Formal scope.</b> The development uses Lean 4.37.0 and pinned Mathlib. Virial.Solution explicitly assumes classical regularity and commutation of derivatives. The limiting readout is defined using expanding windows. No exchange of an infinite integral with a time derivative is asserted. The channels theorem is pointwise and finite-dimensional. Its hypotheses can be checked on directional values without requiring a trajectory simulation.")
p("<b>Reproduction.</b> In the Project directory, build the following modules. The worker also audits transitive axioms of every named theorem in its fixed library. The allowlist is propext, Classical.choice and Quot.sound.")
code("lake build LeanMath.Channels LeanMath.Instability LeanMath.Kinetic")
code("Main results    Readout.readout_iff    Readout.lower_bound    Instability.ratio")
p("Inspect the complete statements in Project/LeanMath, including Virial.physical_window, Readout.certify, Channels.spread and Channels.sharp. The test harness qa/references.mjs replays selected instances against the installed worker. The plot, interpretive discussion and literature comparison are outside the kernel checks.")
p("<b>Status and provenance.</b> This private research draft and the accompanying Lean development were generated with OpenAI Codex in LeanMath. No human authorship, institutional endorsement, peer review or priority is claimed. The project produced no laboratory data. The proposed contribution is the specific inverse calibration, its corrected finite-window formulation, and the explicit uniform counterexample.")
heading("References")
def ref(i,info,url):
    global y
    before=y
    p('<b>['+str(i)+']</b>  '+info+'  <font color="#414751"><u>'+url.split("://")[1]+'</u></font>',10.45,12.8,6)
    c.linkURL(url,(M,y+4,W-M,before),relative=0,thickness=0)
ref(1,"S. Weigert (1996). How to determine a quantum state by measurements: The Pauli problem for a particle with arbitrary potential. <i>Physical Review A</i> 53, 2078–2083.","https://doi.org/10.1103/PhysRevA.53.2078")
ref(2,"K. Berndl, D. Dürr, S. Goldstein, G. Peruzzi and N. Zanghì (1995). On the global existence of Bohmian mechanics. <i>Communications in Mathematical Physics</i> 173, 647–674.","https://doi.org/10.1007/BF02101660")
ref(3,"M. J. W. Hall (2001). Exact uncertainty relations: technical details. Preprint.","https://arxiv.org/abs/quant-ph/0103072")
ref(4,"S. Sen and E. I. Tellgren (2018). A local tensor that unifies kinetic energy density and vorticity in density functional theory. <i>Journal of Chemical Physics</i> 149, 144109.","https://doi.org/10.1063/1.5041931")
ref(5,"R. Requist, C. Li and E. K. U. Gross (2022). Geometric energy transfer in two-component systems. <i>Philosophical Transactions of the Royal Society A</i> 380, 20200383.","https://doi.org/10.1098/rsta.2020.0383")
ref(6,"K. Renziehausen and I. Barth (2018). Many-particle quantum hydrodynamics: Exact equations and pressure tensors. <i>Progress of Theoretical and Experimental Physics</i>, 013A05.","https://arxiv.org/abs/1707.04474")
ref(7,"R. L. Frank and R. Seiringer (2008). Non-linear ground state representations and sharp Hardy inequalities. Preprint version.","https://arxiv.org/abs/0803.0503")
ref(8,"D. Hangleiter, M. Kliesch, M. Schwarz and J. Eisert (2017). Direct certification of a class of quantum simulations. <i>Quantum Science and Technology</i> 2, 015004.","https://doi.org/10.1088/2058-9565/2/1/015004")
ref(9,"E. Deotto and G. C. Ghirardi (1998). Bohmian mechanics revisited. <i>Foundations of Physics</i> 28, 1–30.","https://doi.org/10.1023/A:1018752202576")
assert y > 54, (num,y)
print(num,round(y))
c.save()
from pypdf import PdfReader
doc=PdfReader(file)
assert len(doc.pages)==7 and sum(len(pg.get("/Annots",[])) for pg in doc.pages)==9
assert all(len(pg.extract_text())>900 for pg in doc.pages)
print("Verified 7 pages, text extraction, 9 links.")
