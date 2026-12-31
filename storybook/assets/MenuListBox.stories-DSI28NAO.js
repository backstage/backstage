import{r as s,j as e,p as g}from"./iframe-szdneZM6.js";import{T as h}from"./TestRouter-BA0EXduC.js";import{F as M}from"./Flex-CSOVqkI2.js";import{a,h as c,g as o}from"./Menu-CVaj9v8_.js";import{B}from"./BUIProvider-BAhmEzix.js";import{T as j}from"./Text-WQ4ZWUaB.js";import{B as l}from"./Button-DEF4R4lF.js";import"./preload-helper-PPVm8Dsz.js";import"./index-2ao5BfCM.js";import"./Autocomplete-BasfD70z.js";import"./utils-C4RF0IDF.js";import"./useObjectRef-DE3N0whz.js";import"./keyboard-kZmoO_aD.js";import"./filterDOMProps-BJlnOkd3.js";import"./openLink-B_YCBKfk.js";import"./getMetaValue-D7IbL65h.js";import"./useFocusRing-BHhgOeCh.js";import"./useEvent-CgqPwiY2.js";import"./useLabels-x64S6SgS.js";import"./useLocalizedStringFormatter-BGf6GPwz.js";import"./I18nProvider-CtnnjpJf.js";import"./useControlledState-D3yyAaAc.js";import"./Button-ClirfJh4.js";import"./Label-CndCL8qM.js";import"./Hidden-DFwQ9UX0.js";import"./useLabel-B6TXdGMb.js";import"./number-WZ2Tg-VC.js";import"./useButton-9_iyBvKn.js";import"./usePress-B_KGYK52.js";import"./textSelection-D9cJ3HeU.js";import"./useHover-DIAovsWe.js";import"./useLoadMoreSentinel-DqvzX3PF.js";import"./CollectionBuilder-Cy6sP_kw.js";import"./useCollection-1PiecNDL.js";import"./FocusScope-BgUpHfkk.js";import"./Input-C9RyuZJQ.js";import"./ListBox-BzivzyoZ.js";import"./SelectionIndicator-Dz8PLQmD.js";import"./Separator-BfLeDXV1.js";import"./Text-CvBc0KHR.js";import"./useListState-Cim3rA1C.js";import"./Dialog--qIn5prd.js";import"./Heading-R0tEqU7i.js";import"./useOverlayTriggerState-BwkOyL1n.js";import"./VisuallyHidden-DuqfCDvr.js";import"./animation-VcfWqhW7.js";import"./SearchField-DaYDIx-_.js";import"./FieldError-BJwQujeb.js";import"./Form-DnqVCRvH.js";import"./useFormValidation-DWs_1SHI.js";import"./useTextField-DvffCEau.js";import"./useField-S3pBwUXN.js";import"./useFormReset-BKzhaGy-.js";import"./Virtualizer-OkI7-3Zv.js";import"./useFilter-CLq-s5xg.js";import"./index-DJ_Gw8a6.js";import"./getNodeText-BHtim3QU.js";import"./BUIRoutingProvider-7nLmXsd8.js";const d=g.meta({title:"Backstage UI/MenuListBox",component:a,decorators:[r=>e.jsx(h,{children:e.jsx(B,{children:e.jsx(r,{})})})]}),n=d.story({args:{children:null},render:()=>e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsxs(c,{children:[e.jsx(o,{children:"Item 1"}),e.jsx(o,{children:"Item 2"}),e.jsx(o,{children:"Item 3"})]})]})}),m=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState(new Set(["paul"]));return e.jsxs(M,{direction:"column",gap:"2",align:"start",children:[e.jsxs(j,{children:["Selected: ",Array.from(r).join(", ")]}),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsxs(c,{selectionMode:"multiple",selectedKeys:r,onSelectionChange:i,children:[e.jsx(o,{id:"john",children:"John Lennon"},"item1"),e.jsx(o,{id:"paul",children:"Paul McCartney"},"item2"),e.jsx(o,{id:"george",children:"George Harrison"},"item3"),e.jsx(o,{id:"ringo",children:"Ringo Starr"},"item4")]})]})]})}}),p=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState([]);return s.useEffect(()=>{fetch("https://pokeapi.co/api/v2/pokemon?limit=1000").then(t=>t.json()).then(t=>{i(t.results)}).catch(t=>{console.error("Error fetching Pokemon:",t)})},[]),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsx(c,{items:r,virtualized:!0,children:r.map((t,x)=>e.jsx(o,{id:t.name,children:t.name.charAt(0).toUpperCase()+t.name.slice(1)},x))})]})}}),u=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState([]);return s.useEffect(()=>{fetch("https://pokeapi.co/api/v2/pokemon?limit=1000").then(t=>t.json()).then(t=>{i(t.results)}).catch(t=>{console.error("Error fetching Pokemon:",t)})},[]),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsx(c,{items:r,virtualized:!0,maxHeight:"300px",children:r.map((t,x)=>e.jsx(o,{id:t.name,children:t.name.charAt(0).toUpperCase()+t.name.slice(1)},x))})]})}});n.input.parameters={...n.input.parameters,docs:{...n.input.parameters?.docs,source:{originalSource:`meta.story({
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
