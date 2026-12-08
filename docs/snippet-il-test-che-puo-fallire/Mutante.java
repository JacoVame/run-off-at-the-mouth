public class Mutante {
    static boolean originale(int age) { return age >= 18; }
    static boolean mutante(int age)   { return age >  18; }
    interface F { boolean f(int x); }
    static boolean suite(F f, boolean con18) {
        boolean ok = f.f(25) && !f.f(10);
        if (con18) ok = ok && f.f(18);
        return ok;
    }
    public static void main(String[] a) {
        System.out.println("suite 2 test su originale: " + suite(Mutante::originale, false));
        System.out.println("suite 2 test su mutante:   " + suite(Mutante::mutante, false) + "  (mutante SOPRAVVIVE)");
        System.out.println("suite 3 test su originale: " + suite(Mutante::originale, true));
        System.out.println("suite 3 test su mutante:   " + suite(Mutante::mutante, true) + "  (mutante UCCISO)");
        // mutante equivalente: max con > oppure >=
        int bad = 0;
        for (int x=-50;x<=50;x++) for (int y=-50;y<=50;y++) {
            int m1 = x > y ? x : y, m2 = x >= y ? x : y;
            if (m1 != m2) bad++;
        }
        System.out.println("max: differenze tra > e >= su 101x101 coppie = " + bad);
    }
}
