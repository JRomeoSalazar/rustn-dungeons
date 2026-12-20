fn main() {
    let item = String::from("farol");
    {
        let item = String::from("pico");
        println!("Dentro: {item}");
    }
    println!("Fuera: {item}");
}
