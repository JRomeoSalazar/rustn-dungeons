fn main() {
    let chest = String::from("llave inglesa"); //@create
    let hand = chest; //@move
    println!("En la mano: {hand}"); //@use-hand
    println!("En el cofre: {chest}"); //@use-chest
}
