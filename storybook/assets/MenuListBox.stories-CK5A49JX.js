import{r as s,j as e,p as g}from"./iframe-BtvOo3VJ.js";import{T as h}from"./TestRouter-1kvEimUn.js";import{F as M}from"./Flex-CAKjnk2i.js";import{a,h as c,g as o}from"./Menu-ORWa1p3B.js";import{B}from"./BUIProvider-B_7dgsEJ.js";import{T as j}from"./Text-BXNv118Y.js";import{B as l}from"./Button-zvT250IO.js";import"./preload-helper-PPVm8Dsz.js";import"./index-CRhF2GZ1.js";import"./Autocomplete-SMR5cJxp.js";import"./utils-EfuOING2.js";import"./useObjectRef-DoQiTI_Y.js";import"./keyboard-aR30dB6k.js";import"./filterDOMProps-QA-AE9bE.js";import"./openLink-B4sF6Lbl.js";import"./getMetaValue-Ciie50y4.js";import"./useFocusRing-UNBL1K6_.js";import"./useEvent-DwJGdyXE.js";import"./useLabels-2pl0wiky.js";import"./useLocalizedStringFormatter-BJg8iJOT.js";import"./I18nProvider-2tNwmpId.js";import"./useControlledState-Bussyi8Z.js";import"./Button-B949pR6m.js";import"./Label-DPNFIRgD.js";import"./Hidden-eHX5Bj47.js";import"./useLabel-CxKLn0mw.js";import"./number-nhn5OECu.js";import"./useButton-DU8e_D9v.js";import"./usePress-CS85Dfaa.js";import"./textSelection-DeRxzHHU.js";import"./useHover-BoxDAK9q.js";import"./useLoadMoreSentinel-BZzWqD7g.js";import"./CollectionBuilder-CFyXoM7A.js";import"./useCollection-C7zVpysV.js";import"./FocusScope-CidfQCqn.js";import"./Input-DV2h9leg.js";import"./ListBox-kAKS78q1.js";import"./SelectionIndicator-D9SzhdUL.js";import"./Separator-DuKEds9l.js";import"./Text-CE0xQix5.js";import"./useListState-1wCYlX8B.js";import"./Dialog-DhiW1TVp.js";import"./Heading-DZ7R-VW6.js";import"./useOverlayTriggerState-ByoJ5Jcx.js";import"./VisuallyHidden-CRSHrk8h.js";import"./animation-CMtB52UL.js";import"./SearchField-ChQq8XBN.js";import"./FieldError-TVNijSW9.js";import"./Form-BoKIvfLm.js";import"./useFormValidation-CTysNA6d.js";import"./useTextField-ByQc-R8C.js";import"./useField-2Jc2rL9i.js";import"./useFormReset-D5CUqTl6.js";import"./Virtualizer-3xDoe3ya.js";import"./useFilter-C9S59HvC.js";import"./index-Bg82LqBH.js";import"./getNodeText-CQLDt-kA.js";import"./BUIRoutingProvider-DYGGRSPY.js";const d=g.meta({title:"Backstage UI/MenuListBox",component:a,decorators:[r=>e.jsx(h,{children:e.jsx(B,{children:e.jsx(r,{})})})]}),n=d.story({args:{children:null},render:()=>e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsxs(c,{children:[e.jsx(o,{children:"Item 1"}),e.jsx(o,{children:"Item 2"}),e.jsx(o,{children:"Item 3"})]})]})}),m=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState(new Set(["paul"]));return e.jsxs(M,{direction:"column",gap:"2",align:"start",children:[e.jsxs(j,{children:["Selected: ",Array.from(r).join(", ")]}),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsxs(c,{selectionMode:"multiple",selectedKeys:r,onSelectionChange:i,children:[e.jsx(o,{id:"john",children:"John Lennon"},"item1"),e.jsx(o,{id:"paul",children:"Paul McCartney"},"item2"),e.jsx(o,{id:"george",children:"George Harrison"},"item3"),e.jsx(o,{id:"ringo",children:"Ringo Starr"},"item4")]})]})]})}}),p=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState([]);return s.useEffect(()=>{fetch("https://pokeapi.co/api/v2/pokemon?limit=1000").then(t=>t.json()).then(t=>{i(t.results)}).catch(t=>{console.error("Error fetching Pokemon:",t)})},[]),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsx(c,{items:r,virtualized:!0,children:r.map((t,x)=>e.jsx(o,{id:t.name,children:t.name.charAt(0).toUpperCase()+t.name.slice(1)},x))})]})}}),u=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState([]);return s.useEffect(()=>{fetch("https://pokeapi.co/api/v2/pokemon?limit=1000").then(t=>t.json()).then(t=>{i(t.results)}).catch(t=>{console.error("Error fetching Pokemon:",t)})},[]),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsx(c,{items:r,virtualized:!0,maxHeight:"300px",children:r.map((t,x)=>e.jsx(o,{id:t.name,children:t.name.charAt(0).toUpperCase()+t.name.slice(1)},x))})]})}});n.input.parameters={...n.input.parameters,docs:{...n.input.parameters?.docs,source:{originalSource:`meta.story({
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
