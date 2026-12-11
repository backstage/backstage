import{j as e,r as o,X as h}from"./iframe-DxMl12f0.js";import{s as y,M as S}from"./api-CKdTnr4I.js";import{c as L}from"./SearchResult-DUGHnLAN.js";import{S as s}from"./SearchResultList-B0XxRTzh.js";import{S as q}from"./SearchContext-DNG97Zai.js";import{L as f}from"./ListItemText-C-E6HPYW.js";import{H as x}from"./DefaultResultListItem-Cpha_BNz.js";import{C as j}from"./icons-CHzni_jm.js";import{w as P,c as C}from"./appWrappers-C_ticbkj.js";import{L as w}from"./ListItem-B9dO6LJp.js";import{L as A}from"./ListItemIcon-DgytB8PB.js";import{c as _}from"./Plugin-CqyHp-cE.js";import{S as R}from"./Grid-BCWxXTZ2.js";import{L as W}from"./Link-ogMhPh6a.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-U1ULjY1C.js";import"./useAsync-D6VzAJZ2.js";import"./useMountedState-B669mH9-.js";import"./lodash-wqgD02MN.js";import"./useElementFilter-DVFhg4Pa.js";import"./componentData-CEy4qOD7.js";import"./List-C0rZ6yzV.js";import"./ListContext-BTWKkEel.js";import"./translation-D_Ud_Xd5.js";import"./EmptyState-3ukh8psD.js";import"./makeStyles-44VFrbh_.js";import"./Progress-BuGL3Kx6.js";import"./LinearProgress-D7Pu4Mra.js";import"./Box-BC1HL3Ls.js";import"./styled-ONfHsp8i.js";import"./ResponseErrorPanel-BIGmtwQb.js";import"./ErrorPanel-B6O4JDLb.js";import"./WarningPanel-O5euDXFE.js";import"./ExpandMore-D35Yx9sU.js";import"./AccordionDetails-0xpdVhxf.js";import"./index-B9sM2jn7.js";import"./Collapse-CxMEEhG8.js";import"./MarkdownContent-BfH1gvvk.js";import"./CopyTextButton-kRS-gugY.js";import"./useCopyToClipboard-CplqSqE6.js";import"./Tooltip-DlwoqS5z.js";import"./useObjectRef-DkL9ubw7.js";import"./useOverlayTriggerState-DjuoS1Pd.js";import"./utils-3NL5k6MD.js";import"./useFocusRing-BUeBOB9T.js";import"./number-LN-ZkhTW.js";import"./I18nProvider-UDqz1BBj.js";import"./useControlledState-CB_Dp0WN.js";import"./useTooltipTriggerState-BgJ1Vo_J.js";import"./animation-C2Y7bT54.js";import"./useHover-9R4RWvxN.js";import"./ButtonIcon-WhgPGHf-.js";import"./Button-sP6EbfUV.js";import"./Label-DO3oNf8-.js";import"./Hidden-CNVj1O9n.js";import"./useLabel-BboIV_hU.js";import"./useLabels-zLztKJui.js";import"./useButton-qEEs7uYK.js";import"./usePress-DgtfUK3u.js";import"./textSelection-BT0jY6mz.js";import"./getMetaValue-0DfvLMPS.js";import"./index-B_F3XhPU.js";import"./Divider-w3yAc4RN.js";import"./CodeSnippet-DAq8h3r2.js";import"./useApp-BKUmT3mR.js";import"./index-nzz-P8v-.js";import"./WebStorage-Cdsp1CpG.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-C29aemDi.js";import"./useIsomorphicLayoutEffect-DSuJCO6t.js";import"./BUIProvider-CODZF7Gz.js";import"./useRouteRef-BDlqF1r0.js";import"./index-CYqPPhrx.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),tt={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
  return <SearchContextProvider>
      <SearchResultList />
    </SearchContextProvider>;
}`,...n.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <SearchResultList query={query} />;
}`,...a.parameters?.docs?.source}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, {
    query: () => new Promise<SearchResultSet>(() => {})
  }]]}>
      <SearchResultList query={query} />
    </TestApiProvider>;
}`,...c.parameters?.docs?.source}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, {
    query: () => new Promise<SearchResultSet>(() => {
      throw new Error();
    })
  }]]}>
      <SearchResultList query={query} />
    </TestApiProvider>;
}`,...u.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, new MockSearchApi()]]}>
      <SearchResultList query={query} />
    </TestApiProvider>;
}`,...m.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, new MockSearchApi()]]}>
      <SearchResultList query={query} noResultsComponent={<ListItemText primary="No results were found" />} />
    </TestApiProvider>;
}`,...p.parameters?.docs?.source}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['custom']
  });
  return <SearchResultList query={query} renderResultItem={({
    type,
    document,
    highlight,
    rank
  }) => {
    switch (type) {
      case 'custom':
        return <CustomResultListItem key={document.location} icon={<CatalogIcon />} result={document} highlight={highlight} rank={rank} />;
      default:
        return <DefaultResultListItem key={document.location} result={document} />;
    }
  }} />;
}`,...l.parameters?.docs?.source}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  const plugin = createPlugin({
    id: 'plugin'
  });
  const DefaultSearchResultListItem = plugin.provide(createSearchResultListItemExtension({
    name: 'DefaultResultListItem',
    component: async () => DefaultResultListItem
  }));
  return <SearchResultList query={query}>
      <DefaultSearchResultListItem />
    </SearchResultList>;
}`,...d.parameters?.docs?.source}}};const rt=["Default","WithQuery","Loading","WithError","WithDefaultNoResultsComponent","WithCustomNoResultsComponent","WithCustomResultItem","WithResultItemExtensions"];export{n as Default,c as Loading,p as WithCustomNoResultsComponent,l as WithCustomResultItem,m as WithDefaultNoResultsComponent,u as WithError,a as WithQuery,d as WithResultItemExtensions,rt as __namedExportsOrder,tt as default};
