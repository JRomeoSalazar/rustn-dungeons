fn main() {
    let tool = String::from("sierra");
    /*<call*/let tool = inspect(tool);/*>*/
    println!("Sigues teniendo: {tool}");
}

fn inspect(item: String) -> String {
    println!("Examinas: {item}");
    /*<back*/item/*>*/
}
