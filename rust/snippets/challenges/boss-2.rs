fn main() {
    let lantern = String::from("farol"); //@create
    for door in 1..=2 { //@loop
        println!("Puerta {door}"); //@door
        pay_toll(lantern); //@pay
    }
}

fn pay_toll(item: String) { //@param
    println!("El Recaudador se queda: {item}");
}
