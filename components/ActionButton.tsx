'use client';

import Image from "next/image";
import Link from "next/link";
import { IconType } from "react-icons";

interface ActionButtonProps {
  label: string;
  Icon: IconType;
  name: string;
  id: string;
}

export default function ActionButton({label, id, name, Icon}: ActionButtonProps) {

  return (
    <Link href={name==='shop'? `/${id}` : name==='home'? `/` : name==='need'? `/i_need` : `/community`} className="px-5 py-2 rounded-3xl bg-[var(--white)] relative gap-2 text-sm flex items-center text-[var(--black)] font-light border border-[#88888870] cursor-pointer ">
     {name==='home'? 
     <Image width={15} height={15} src={'/logo.svg'} alt="skwermkt logo" className="animate-bounce"/>
     :
     <Icon className="text-lg" style={{color: name==='community' ? 'var(--danger)' : 'var(--black)'}} />
    }
     {label}
    </Link>
  );
}