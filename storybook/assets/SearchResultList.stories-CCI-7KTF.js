import{j as e,r as o,X as h}from"./iframe-BZBObgiA.js";import{s as y,M as S}from"./api-_ZRHXARV.js";import{c as L}from"./SearchResult-CIwUOa1J.js";import{S as s}from"./SearchResultList-DFiNJ6Wf.js";import{S as q}from"./SearchContext-DjzhcApf.js";import{L as f}from"./ListItemText-IbXCG5A1.js";import{H as x}from"./DefaultResultListItem-BbxKafWk.js";import{C as j}from"./icons-CA2EXvEg.js";import{w as P,c as C}from"./appWrappers-CqQ_uH0V.js";import{L as w}from"./ListItem-90uLtDEQ.js";import{L as A}from"./ListItemIcon-C4QFQpPN.js";import{c as _}from"./Plugin-4lL6ZG2v.js";import{S as R}from"./Grid-CftrESZV.js";import{L as W}from"./Link-9C0ZPH1r.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-Be6Ju6f6.js";import"./useAsync-kh8ek1AN.js";import"./useMountedState-BA5AyW1E.js";import"./lodash-Kht4WEvb.js";import"./useElementFilter-CebDyjov.js";import"./componentData-D9n_98Zz.js";import"./List-bIT8nTf-.js";import"./ListContext-Dz8cW78l.js";import"./translation-Di04nPn_.js";import"./EmptyState-BfXCq0pF.js";import"./makeStyles-drSQGLLH.js";import"./Progress-BiLOkjnz.js";import"./LinearProgress--pWkQeWD.js";import"./Box-CmmHBkSw.js";import"./styled-TyPmbUnR.js";import"./ResponseErrorPanel-B4g3fXNf.js";import"./ErrorPanel-DmNJVj65.js";import"./WarningPanel-Dx_IdE13.js";import"./ExpandMore-BxX94Zg9.js";import"./AccordionDetails-CU_zfc54.js";import"./index-B9sM2jn7.js";import"./Collapse-UJeu90Gj.js";import"./MarkdownContent-CfUNJS9G.js";import"./CopyTextButton-BJWdtK7U.js";import"./useCopyToClipboard-C3_smziw.js";import"./Tooltip-DlO4e2-_.js";import"./useObjectRef-DBH6oAW6.js";import"./useOverlayTriggerState-DVcYvQCB.js";import"./utils-C1B7bEcI.js";import"./useFocusRing-DsawDYzN.js";import"./number-DbrPlcyt.js";import"./I18nProvider-dShRF4M4.js";import"./useControlledState-CDwW8Mx5.js";import"./useTooltipTriggerState-D0Xn0h01.js";import"./animation-D4IYHC0x.js";import"./useHover-CCuEBajy.js";import"./ButtonIcon-C1OEytVm.js";import"./Button-WzWbdkZ-.js";import"./Label-DjVxMlQz.js";import"./Hidden-Bx8Iwlrt.js";import"./useLabel-Bxw0mHd3.js";import"./useLabels-BSrgJ2w7.js";import"./useButton-CinB0lSH.js";import"./usePress-ImiIimTs.js";import"./textSelection-C-REC0DQ.js";import"./getMetaValue-DLcarffs.js";import"./index-BMza9I0G.js";import"./Divider-C0QueyKR.js";import"./CodeSnippet-BHa83Pf1.js";import"./useApp-CsgSpmto.js";import"./index-BogpzMTj.js";import"./WebStorage-C6F3i_h-.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-Zc-JOBVC.js";import"./useIsomorphicLayoutEffect-Bb7-gueE.js";import"./BUIProvider-Ckpp5aJj.js";import"./useRouteRef-kyp2DTBv.js";import"./index-CNrH1smk.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),tt={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
