fn main() {
    let purse = 12;
    let mut gold = purse;
    let sign = String::from("Peaje");
    let receipt = sign.clone();

    for door in 1..=2 {
        gold = charge_toll(gold);
        println!("{sign} {door}: quedan {gold}");
    }
    println!("{receipt}: de {purse} a {gold}");
}

fn charge_toll(gold: i32) -> i32 {
    if gold > 5 { gold - 5 } else { 0 }
}
