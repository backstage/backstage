import{r as s,j as e,p as g}from"./iframe-DTXOtOZy.js";import{T as h}from"./TestRouter-Bg3-3tzZ.js";import{F as M}from"./Flex-DwzzqxZD.js";import{a,h as c,g as o}from"./Menu-dyfo9JuF.js";import{B}from"./BUIProvider-dY7GrwJv.js";import{T as j}from"./Text-DdlSo9B5.js";import{B as l}from"./Button-DE0xuPMV.js";import"./preload-helper-PPVm8Dsz.js";import"./index-jYZ2XcOv.js";import"./Autocomplete-4xgGQIkQ.js";import"./utils-MkFKO6if.js";import"./useObjectRef-CIEsT_q6.js";import"./keyboard-Ca4nYyx2.js";import"./filterDOMProps-BPZYYRmM.js";import"./openLink-6FD6YHd-.js";import"./getMetaValue-CU0VvuAr.js";import"./useFocusRing-BvzMcejy.js";import"./useEvent-BJ-iJDIa.js";import"./useLabels-pfzjUnho.js";import"./useLocalizedStringFormatter-VYvHEzj5.js";import"./I18nProvider-BZwNWYaz.js";import"./useControlledState-GURAuWfY.js";import"./Button-DmoqzWnY.js";import"./Label-CuVlE5rk.js";import"./Hidden-BSbNdDku.js";import"./useLabel-CXhVEpe2.js";import"./number-BfM61LZI.js";import"./useButton-CSbGpo9h.js";import"./usePress-Bxua8ZZv.js";import"./textSelection-CoSa7Rk4.js";import"./useHover-DGe9Vy1b.js";import"./useLoadMoreSentinel-DjwMdCXS.js";import"./CollectionBuilder-jrprUP2N.js";import"./useCollection-y91t-Fb1.js";import"./FocusScope-C9tMhMHL.js";import"./Input-Dhbzs7Hj.js";import"./ListBox-Bm7EzjzN.js";import"./SelectionIndicator-BiCiuc5d.js";import"./Separator-BNb23lbq.js";import"./Text-DYQVXMLT.js";import"./useListState-CKXEn4c3.js";import"./Dialog-DMPoDDDW.js";import"./Heading-CC4GZbwC.js";import"./useOverlayTriggerState-DPSCHDLA.js";import"./VisuallyHidden-DHt-jw_u.js";import"./animation-C9F86sgJ.js";import"./SearchField-NQjBdzEv.js";import"./FieldError-BmOCB3Ow.js";import"./Form-DksU7y3D.js";import"./useFormValidation-SZybrpdd.js";import"./useTextField-3fd0xrd1.js";import"./useField-D6oe9XJt.js";import"./useFormReset--LmhP8AR.js";import"./Virtualizer-yud6l1wd.js";import"./useFilter-CRKSnVmb.js";import"./index-DCju3XKR.js";import"./getNodeText-79mImkhk.js";import"./BUIRoutingProvider-DgCQv4CT.js";const d=g.meta({title:"Backstage UI/MenuListBox",component:a,decorators:[r=>e.jsx(h,{children:e.jsx(B,{children:e.jsx(r,{})})})]}),n=d.story({args:{children:null},render:()=>e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsxs(c,{children:[e.jsx(o,{children:"Item 1"}),e.jsx(o,{children:"Item 2"}),e.jsx(o,{children:"Item 3"})]})]})}),m=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState(new Set(["paul"]));return e.jsxs(M,{direction:"column",gap:"2",align:"start",children:[e.jsxs(j,{children:["Selected: ",Array.from(r).join(", ")]}),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsxs(c,{selectionMode:"multiple",selectedKeys:r,onSelectionChange:i,children:[e.jsx(o,{id:"john",children:"John Lennon"},"item1"),e.jsx(o,{id:"paul",children:"Paul McCartney"},"item2"),e.jsx(o,{id:"george",children:"George Harrison"},"item3"),e.jsx(o,{id:"ringo",children:"Ringo Starr"},"item4")]})]})]})}}),p=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState([]);return s.useEffect(()=>{fetch("https://pokeapi.co/api/v2/pokemon?limit=1000").then(t=>t.json()).then(t=>{i(t.results)}).catch(t=>{console.error("Error fetching Pokemon:",t)})},[]),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsx(c,{items:r,virtualized:!0,children:r.map((t,x)=>e.jsx(o,{id:t.name,children:t.name.charAt(0).toUpperCase()+t.name.slice(1)},x))})]})}}),u=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState([]);return s.useEffect(()=>{fetch("https://pokeapi.co/api/v2/pokemon?limit=1000").then(t=>t.json()).then(t=>{i(t.results)}).catch(t=>{console.error("Error fetching Pokemon:",t)})},[]),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsx(c,{items:r,virtualized:!0,maxHeight:"300px",children:r.map((t,x)=>e.jsx(o,{id:t.name,children:t.name.charAt(0).toUpperCase()+t.name.slice(1)},x))})]})}});n.input.parameters={...n.input.parameters,docs:{...n.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    children: null
  },
  render: () => <MenuTrigger isOpen>
      <Button aria-label="Menu">Menu</Button>
      <MenuListBox>
        <MenuListBoxItem>Item 1</MenuListBoxItem>
        <MenuListBoxItem>Item 2</MenuListBoxItem>
        <MenuListBoxItem>Item 3</MenuListBoxItem>
      </MenuListBox>
    </MenuTrigger>
})`,...n.input.parameters?.docs?.source}}};m.input.parameters={...m.input.parameters,docs:{...m.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...Default.input.args
  },
  render: () => {
    const [selected, setSelected] = useState<Selection>(new Set(['paul']));
    return <Flex direction="column" gap="2" align="start">
        <Text>Selected: {Array.from(selected).join(', ')}</Text>
        <MenuTrigger isOpen>
          <Button aria-label="Menu">Menu</Button>
          <MenuListBox selectionMode="multiple" selectedKeys={selected} onSelectionChange={setSelected}>
            <MenuListBoxItem key="item1" id="john">
              John Lennon
            </MenuListBoxItem>
            <MenuListBoxItem key="item2" id="paul">
              Paul McCartney
            </MenuListBoxItem>
            <MenuListBoxItem key="item3" id="george">
              George Harrison
            </MenuListBoxItem>
            <MenuListBoxItem key="item4" id="ringo">
              Ringo Starr
            </MenuListBoxItem>
          </MenuListBox>
        </MenuTrigger>
      </Flex>;
  }
})`,...m.input.parameters?.docs?.source}}};p.input.parameters={...p.input.parameters,docs:{...p.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...Default.input.args
  },
  render: () => {
    const [pokemon, setPokemon] = useState<Array<{
      name: string;
      url: string;
    }>>([]);
    useEffect(() => {
      fetch('https://pokeapi.co/api/v2/pokemon?limit=1000').then(response => response.json()).then(data => {
        setPokemon(data.results);
      }).catch(error => {
        console.error('Error fetching Pokemon:', error);
      });
    }, []);
    return <MenuTrigger isOpen>
        <Button aria-label="Menu">Menu</Button>
        <MenuListBox items={pokemon} virtualized>
          {pokemon.map((p, index) => <MenuListBoxItem key={index} id={p.name}>
              {p.name.charAt(0).toUpperCase() + p.name.slice(1)}
            </MenuListBoxItem>)}
        </MenuListBox>
      </MenuTrigger>;
  }
})`,...p.input.parameters?.docs?.source}}};u.input.parameters={...u.input.parameters,docs:{...u.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...Default.input.args
  },
  render: () => {
    const [pokemon, setPokemon] = useState<Array<{
      name: string;
      url: string;
    }>>([]);
    useEffect(() => {
      fetch('https://pokeapi.co/api/v2/pokemon?limit=1000').then(response => response.json()).then(data => {
        setPokemon(data.results);
      }).catch(error => {
        console.error('Error fetching Pokemon:', error);
      });
    }, []);
    return <MenuTrigger isOpen>
        <Button aria-label="Menu">Menu</Button>
        <MenuListBox items={pokemon} virtualized maxHeight="300px">
          {pokemon.map((p, index) => <MenuListBoxItem key={index} id={p.name}>
              {p.name.charAt(0).toUpperCase() + p.name.slice(1)}
            </MenuListBoxItem>)}
        </MenuListBox>
      </MenuTrigger>;
  }
})`,...u.input.parameters?.docs?.source}}};const ye=["Default","Controlled","Virtualized","VirtualizedMaxHeight"];export{m as Controlled,n as Default,p as Virtualized,u as VirtualizedMaxHeight,ye as __namedExportsOrder};
