import{r as s,j as e,p as g}from"./iframe-Cwfxd84X.js";import{T as h}from"./TestRouter-C7Q0bota.js";import{F as M}from"./Flex-sug3CTz-.js";import{a,h as c,g as o}from"./Menu-DrXR7UEV.js";import{B}from"./BUIProvider-B-LVQRdr.js";import{T as j}from"./Text-DEKFOm4c.js";import{B as l}from"./Button-yrm1IHRR.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BCaTiDMj.js";import"./Autocomplete-DqO2nQ0O.js";import"./utils--IbwqUh5.js";import"./useObjectRef-wLxJ2QXz.js";import"./keyboard-BwU5vcMZ.js";import"./filterDOMProps-SqVBlljH.js";import"./openLink-obHgafK9.js";import"./getMetaValue-Ct4QwshI.js";import"./useFocusRing-ct1I2PsY.js";import"./useEvent-BlEDANHD.js";import"./useLabels-BLdhqOvE.js";import"./useLocalizedStringFormatter-C1CL9Wk2.js";import"./I18nProvider-Cduov8vt.js";import"./useControlledState-RoRNj7bX.js";import"./Button-BJbeLPXM.js";import"./Label-D9bWv_1J.js";import"./Hidden-iRYWaPAD.js";import"./useLabel-CJ4begaz.js";import"./number-Tu81gHvr.js";import"./useButton-BUyGh08D.js";import"./usePress-DZmoTjM5.js";import"./textSelection-BOr35R6k.js";import"./useHover-F-Zqyvov.js";import"./useLoadMoreSentinel-Dltu6BCV.js";import"./CollectionBuilder-FQYItfpx.js";import"./useCollection-BrsR4qJU.js";import"./FocusScope-CNmxVoRm.js";import"./Input-LVIIdFq5.js";import"./ListBox-BeLJnDbU.js";import"./SelectionIndicator-BLCyu_Eu.js";import"./Separator-Bwr_A25U.js";import"./Text-BGYnJflu.js";import"./useListState-Cp2_xkmc.js";import"./Dialog-CxyZgGQ2.js";import"./Heading-DrIueYbj.js";import"./useOverlayTriggerState-CXPfc1r7.js";import"./VisuallyHidden-CxPx5nvn.js";import"./animation-Cdt7aqR1.js";import"./SearchField-CIqrAR12.js";import"./FieldError-om5yaKmb.js";import"./Form-C0SSutFR.js";import"./useFormValidation-BF_FL5kL.js";import"./useTextField-K72aLM5z.js";import"./useField-CMrRMUKV.js";import"./useFormReset-DTe8unGZ.js";import"./Virtualizer-g1RTQK6p.js";import"./useFilter-CYgVICQH.js";import"./index-BKyn4E7X.js";import"./getNodeText-Bqje77nT.js";import"./BUIRoutingProvider-CzWQr7Oa.js";const d=g.meta({title:"Backstage UI/MenuListBox",component:a,decorators:[r=>e.jsx(h,{children:e.jsx(B,{children:e.jsx(r,{})})})]}),n=d.story({args:{children:null},render:()=>e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsxs(c,{children:[e.jsx(o,{children:"Item 1"}),e.jsx(o,{children:"Item 2"}),e.jsx(o,{children:"Item 3"})]})]})}),m=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState(new Set(["paul"]));return e.jsxs(M,{direction:"column",gap:"2",align:"start",children:[e.jsxs(j,{children:["Selected: ",Array.from(r).join(", ")]}),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsxs(c,{selectionMode:"multiple",selectedKeys:r,onSelectionChange:i,children:[e.jsx(o,{id:"john",children:"John Lennon"},"item1"),e.jsx(o,{id:"paul",children:"Paul McCartney"},"item2"),e.jsx(o,{id:"george",children:"George Harrison"},"item3"),e.jsx(o,{id:"ringo",children:"Ringo Starr"},"item4")]})]})]})}}),p=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState([]);return s.useEffect(()=>{fetch("https://pokeapi.co/api/v2/pokemon?limit=1000").then(t=>t.json()).then(t=>{i(t.results)}).catch(t=>{console.error("Error fetching Pokemon:",t)})},[]),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsx(c,{items:r,virtualized:!0,children:r.map((t,x)=>e.jsx(o,{id:t.name,children:t.name.charAt(0).toUpperCase()+t.name.slice(1)},x))})]})}}),u=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState([]);return s.useEffect(()=>{fetch("https://pokeapi.co/api/v2/pokemon?limit=1000").then(t=>t.json()).then(t=>{i(t.results)}).catch(t=>{console.error("Error fetching Pokemon:",t)})},[]),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsx(c,{items:r,virtualized:!0,maxHeight:"300px",children:r.map((t,x)=>e.jsx(o,{id:t.name,children:t.name.charAt(0).toUpperCase()+t.name.slice(1)},x))})]})}});n.input.parameters={...n.input.parameters,docs:{...n.input.parameters?.docs,source:{originalSource:`meta.story({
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
