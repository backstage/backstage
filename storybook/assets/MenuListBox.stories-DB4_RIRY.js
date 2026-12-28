import{r as s,j as e,p as g}from"./iframe-CRjrwID-.js";import{T as h}from"./TestRouter-C4t7lP3h.js";import{F as M}from"./Flex-B7h6rkka.js";import{a,h as c,g as o}from"./Menu-BsatYnts.js";import{B}from"./BUIProvider-GKGmxR_w.js";import{T as j}from"./Text-CDKpofP9.js";import{B as l}from"./Button-Cv7xJ7t1.js";import"./preload-helper-PPVm8Dsz.js";import"./index-C34_sPrG.js";import"./Autocomplete-DdtBy75r.js";import"./utils-DmQ-QJ-d.js";import"./useObjectRef-DbrC0llN.js";import"./keyboard-BpMEnyv5.js";import"./filterDOMProps-CN8wdF8k.js";import"./openLink-C3dJP0L_.js";import"./getMetaValue-BxwAhwpS.js";import"./useFocusRing-NMPcwY3b.js";import"./useEvent-BnsCjMZX.js";import"./useLabels-BTASKy6R.js";import"./useLocalizedStringFormatter-CJokMB1j.js";import"./I18nProvider-BH6PJIns.js";import"./useControlledState-DYeQ9Pdm.js";import"./Button-BIMGAQtv.js";import"./Label-B7Ys711R.js";import"./Hidden-6xcQ2Fas.js";import"./useLabel-Cilm6wZy.js";import"./number-avIWsyeU.js";import"./useButton-D3eYqcq2.js";import"./usePress-B6xFr61S.js";import"./textSelection-D9Bt0O0c.js";import"./useHover-CrD7AjFm.js";import"./useLoadMoreSentinel-B_U3eWeu.js";import"./CollectionBuilder-B0lg1k_0.js";import"./useCollection-C5J4Lhza.js";import"./FocusScope-DtQJ-rfp.js";import"./Input-BqAcegma.js";import"./ListBox-BvD9Zkh9.js";import"./SelectionIndicator-Bcln_U8L.js";import"./Separator-DkNgLydm.js";import"./Text-DIc11uZc.js";import"./useListState-4BQHxnDr.js";import"./Dialog-CrfiLhDE.js";import"./Heading-CkCcsaGo.js";import"./useOverlayTriggerState-DAUsrPTD.js";import"./VisuallyHidden-CudZ6Z7h.js";import"./animation-DjhWjxb5.js";import"./SearchField-BE_vlCkW.js";import"./FieldError-BJimYw_c.js";import"./Form-Bcddjqbw.js";import"./useFormValidation-DUNMjiiM.js";import"./useTextField-0fD1HYos.js";import"./useField-DX9HNayf.js";import"./useFormReset-D6XNO2yS.js";import"./Virtualizer-D_pxm54x.js";import"./useFilter-ApZIwVZ3.js";import"./index-CX9abcNl.js";import"./getNodeText-6e35eyWO.js";import"./BUIRoutingProvider-CJXv1IHT.js";const d=g.meta({title:"Backstage UI/MenuListBox",component:a,decorators:[r=>e.jsx(h,{children:e.jsx(B,{children:e.jsx(r,{})})})]}),n=d.story({args:{children:null},render:()=>e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsxs(c,{children:[e.jsx(o,{children:"Item 1"}),e.jsx(o,{children:"Item 2"}),e.jsx(o,{children:"Item 3"})]})]})}),m=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState(new Set(["paul"]));return e.jsxs(M,{direction:"column",gap:"2",align:"start",children:[e.jsxs(j,{children:["Selected: ",Array.from(r).join(", ")]}),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsxs(c,{selectionMode:"multiple",selectedKeys:r,onSelectionChange:i,children:[e.jsx(o,{id:"john",children:"John Lennon"},"item1"),e.jsx(o,{id:"paul",children:"Paul McCartney"},"item2"),e.jsx(o,{id:"george",children:"George Harrison"},"item3"),e.jsx(o,{id:"ringo",children:"Ringo Starr"},"item4")]})]})]})}}),p=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState([]);return s.useEffect(()=>{fetch("https://pokeapi.co/api/v2/pokemon?limit=1000").then(t=>t.json()).then(t=>{i(t.results)}).catch(t=>{console.error("Error fetching Pokemon:",t)})},[]),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsx(c,{items:r,virtualized:!0,children:r.map((t,x)=>e.jsx(o,{id:t.name,children:t.name.charAt(0).toUpperCase()+t.name.slice(1)},x))})]})}}),u=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState([]);return s.useEffect(()=>{fetch("https://pokeapi.co/api/v2/pokemon?limit=1000").then(t=>t.json()).then(t=>{i(t.results)}).catch(t=>{console.error("Error fetching Pokemon:",t)})},[]),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsx(c,{items:r,virtualized:!0,maxHeight:"300px",children:r.map((t,x)=>e.jsx(o,{id:t.name,children:t.name.charAt(0).toUpperCase()+t.name.slice(1)},x))})]})}});n.input.parameters={...n.input.parameters,docs:{...n.input.parameters?.docs,source:{originalSource:`meta.story({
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
