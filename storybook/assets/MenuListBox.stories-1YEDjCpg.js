import{r as s,j as e,p as g}from"./iframe-BQijJ9-k.js";import{T as h}from"./TestRouter-DHejMsMX.js";import{F as M}from"./Flex-o0QKqyli.js";import{a,h as c,g as o}from"./Menu-BiN8gpWC.js";import{B}from"./BUIProvider-BDKuD02b.js";import{T as j}from"./Text-B12bciYE.js";import{B as l}from"./Button-Bo8CmL0n.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DC4ICdv5.js";import"./Autocomplete-DDvJ8X4E.js";import"./utils-yf_V4vf2.js";import"./useObjectRef-Bj0NYKXY.js";import"./keyboard-CG4FtGqb.js";import"./filterDOMProps-CGFj5bSJ.js";import"./openLink-DedvWc5P.js";import"./getMetaValue-yeooMvCv.js";import"./useFocusRing-64vOhNoL.js";import"./useEvent-Td0jysE3.js";import"./useLabels-DmcuRGG6.js";import"./useLocalizedStringFormatter-SklBqRCO.js";import"./I18nProvider-CFeBLniN.js";import"./useControlledState-Bk2X0dYt.js";import"./Button-lyXAZNqR.js";import"./Label-R4P5q3yg.js";import"./Hidden-94En2gfb.js";import"./useLabel-DTcPSjUS.js";import"./number-DYNl-le8.js";import"./useButton-CbhGrxtC.js";import"./usePress-DQAdJR8p.js";import"./textSelection-C-JZZyz_.js";import"./useHover-BOfuEraN.js";import"./useLoadMoreSentinel-DFIhcNE0.js";import"./CollectionBuilder-DPAV4WLi.js";import"./useCollection-BH_cICCy.js";import"./FocusScope-DeyTBGY2.js";import"./Input-C_zcy0BL.js";import"./ListBox-DnsknXPW.js";import"./SelectionIndicator-B8hmLKo0.js";import"./Separator-7rOiMtGd.js";import"./Text-CjlfHrEA.js";import"./useListState-DIB9zZPA.js";import"./Dialog-BbYtlcr9.js";import"./Heading-6VRJVUAN.js";import"./useOverlayTriggerState-CEidx8x4.js";import"./VisuallyHidden-CyZp66nJ.js";import"./animation-rAb3qa-p.js";import"./SearchField-CFwh9dcO.js";import"./FieldError-BDFAfB9v.js";import"./Form-BtTJ14jK.js";import"./useFormValidation-Dv6BjgY0.js";import"./useTextField-BHRZiyzt.js";import"./useField-DrDyU4xN.js";import"./useFormReset-tQ6hd5Bl.js";import"./Virtualizer-R4eqqBkj.js";import"./useFilter-BjQuGyEc.js";import"./index-BXTg2Gdz.js";import"./getNodeText-CgSisMo1.js";import"./BUIRoutingProvider-Dcp5pTM5.js";const d=g.meta({title:"Backstage UI/MenuListBox",component:a,decorators:[r=>e.jsx(h,{children:e.jsx(B,{children:e.jsx(r,{})})})]}),n=d.story({args:{children:null},render:()=>e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsxs(c,{children:[e.jsx(o,{children:"Item 1"}),e.jsx(o,{children:"Item 2"}),e.jsx(o,{children:"Item 3"})]})]})}),m=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState(new Set(["paul"]));return e.jsxs(M,{direction:"column",gap:"2",align:"start",children:[e.jsxs(j,{children:["Selected: ",Array.from(r).join(", ")]}),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsxs(c,{selectionMode:"multiple",selectedKeys:r,onSelectionChange:i,children:[e.jsx(o,{id:"john",children:"John Lennon"},"item1"),e.jsx(o,{id:"paul",children:"Paul McCartney"},"item2"),e.jsx(o,{id:"george",children:"George Harrison"},"item3"),e.jsx(o,{id:"ringo",children:"Ringo Starr"},"item4")]})]})]})}}),p=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState([]);return s.useEffect(()=>{fetch("https://pokeapi.co/api/v2/pokemon?limit=1000").then(t=>t.json()).then(t=>{i(t.results)}).catch(t=>{console.error("Error fetching Pokemon:",t)})},[]),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsx(c,{items:r,virtualized:!0,children:r.map((t,x)=>e.jsx(o,{id:t.name,children:t.name.charAt(0).toUpperCase()+t.name.slice(1)},x))})]})}}),u=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState([]);return s.useEffect(()=>{fetch("https://pokeapi.co/api/v2/pokemon?limit=1000").then(t=>t.json()).then(t=>{i(t.results)}).catch(t=>{console.error("Error fetching Pokemon:",t)})},[]),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsx(c,{items:r,virtualized:!0,maxHeight:"300px",children:r.map((t,x)=>e.jsx(o,{id:t.name,children:t.name.charAt(0).toUpperCase()+t.name.slice(1)},x))})]})}});n.input.parameters={...n.input.parameters,docs:{...n.input.parameters?.docs,source:{originalSource:`meta.story({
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
