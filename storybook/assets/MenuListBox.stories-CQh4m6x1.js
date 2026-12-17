import{r as s,j as e,p as g}from"./iframe-BFv1KBRp.js";import{T as h}from"./TestRouter-DxD6WZD4.js";import{F as M}from"./Flex-X8swnMpC.js";import{a,h as c,g as o}from"./Menu-kSWjtcHz.js";import{B}from"./BUIProvider-JHfFPaLN.js";import{T as j}from"./Text-jEnYvG4g.js";import{B as l}from"./Button-ClZ3p8_6.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DhlBhLYj.js";import"./Autocomplete-CPP2g-LV.js";import"./utils-BeXR6yW7.js";import"./useObjectRef-CwKriYXh.js";import"./keyboard-DTejeXiH.js";import"./filterDOMProps-CpvZMjAh.js";import"./openLink-J4TW872W.js";import"./getMetaValue-wJYx8Y2w.js";import"./useFocusRing-BtxMrs4Y.js";import"./useEvent-B_O6AS8A.js";import"./useLabels-B7pOfBFj.js";import"./useLocalizedStringFormatter-edVEQ9Pz.js";import"./I18nProvider-BJd2_UjS.js";import"./useControlledState-DyVL--oe.js";import"./Button-jGe_TcnO.js";import"./Label-BWX2huP6.js";import"./Hidden-BXeSsnUB.js";import"./useLabel-B42r5W8T.js";import"./number-DO4mQ6LA.js";import"./useButton-Cty3_2Fs.js";import"./usePress-DAa9TE0W.js";import"./textSelection-D8Et-JPN.js";import"./useHover-5yLYWVSb.js";import"./useLoadMoreSentinel-DgIAWMFo.js";import"./CollectionBuilder-DjvLRScM.js";import"./useCollection-C0R-mtuD.js";import"./FocusScope-6V3KuAlg.js";import"./Input-DtocqcLj.js";import"./ListBox-DaLP8Unf.js";import"./SelectionIndicator-Ci3y4BB6.js";import"./Separator-Ca1UvbFG.js";import"./Text-BR4A0IVh.js";import"./useListState-Dxa2FtHE.js";import"./Dialog-2Rtkx2hm.js";import"./Heading-Bwp5VF38.js";import"./useOverlayTriggerState-CnMZFSTY.js";import"./VisuallyHidden-vZYRGWlG.js";import"./animation-FJIYDZX_.js";import"./SearchField-CK2q-igS.js";import"./FieldError-eRSuw9aN.js";import"./Form-atPaLSMK.js";import"./useFormValidation-BdhLEP9E.js";import"./useTextField-DF2CJyAW.js";import"./useField-CUnL-MfR.js";import"./useFormReset-Bawhk7yk.js";import"./Virtualizer-OPuXqcuH.js";import"./useFilter-CxN5pTYB.js";import"./index-F5Z7CdUs.js";import"./getNodeText-DUPQpEsc.js";import"./BUIRoutingProvider-CfG8YzFY.js";const d=g.meta({title:"Backstage UI/MenuListBox",component:a,decorators:[r=>e.jsx(h,{children:e.jsx(B,{children:e.jsx(r,{})})})]}),n=d.story({args:{children:null},render:()=>e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsxs(c,{children:[e.jsx(o,{children:"Item 1"}),e.jsx(o,{children:"Item 2"}),e.jsx(o,{children:"Item 3"})]})]})}),m=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState(new Set(["paul"]));return e.jsxs(M,{direction:"column",gap:"2",align:"start",children:[e.jsxs(j,{children:["Selected: ",Array.from(r).join(", ")]}),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsxs(c,{selectionMode:"multiple",selectedKeys:r,onSelectionChange:i,children:[e.jsx(o,{id:"john",children:"John Lennon"},"item1"),e.jsx(o,{id:"paul",children:"Paul McCartney"},"item2"),e.jsx(o,{id:"george",children:"George Harrison"},"item3"),e.jsx(o,{id:"ringo",children:"Ringo Starr"},"item4")]})]})]})}}),p=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState([]);return s.useEffect(()=>{fetch("https://pokeapi.co/api/v2/pokemon?limit=1000").then(t=>t.json()).then(t=>{i(t.results)}).catch(t=>{console.error("Error fetching Pokemon:",t)})},[]),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsx(c,{items:r,virtualized:!0,children:r.map((t,x)=>e.jsx(o,{id:t.name,children:t.name.charAt(0).toUpperCase()+t.name.slice(1)},x))})]})}}),u=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState([]);return s.useEffect(()=>{fetch("https://pokeapi.co/api/v2/pokemon?limit=1000").then(t=>t.json()).then(t=>{i(t.results)}).catch(t=>{console.error("Error fetching Pokemon:",t)})},[]),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsx(c,{items:r,virtualized:!0,maxHeight:"300px",children:r.map((t,x)=>e.jsx(o,{id:t.name,children:t.name.charAt(0).toUpperCase()+t.name.slice(1)},x))})]})}});n.input.parameters={...n.input.parameters,docs:{...n.input.parameters?.docs,source:{originalSource:`meta.story({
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
